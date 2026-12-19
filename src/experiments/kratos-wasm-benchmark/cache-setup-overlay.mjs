import assert from 'node:assert/strict';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const [source] = process.argv.slice(2);
assert.ok(source);

async function edit(path, changes) {
  const file = join(source, path);
  let text = await readFile(file, 'utf8');
  for (const [before, after] of changes) {
    assert.equal(text.split(before).length, 2, 'pinned cache hook: ' + before);
    text = text.replace(before, after);
  }
  await writeFile(file, text);
}

await edit('oryx/popx/migration_box.go', [
  ['\t\tmigrationsUp        Migrations', '\t\tsetupInventory      *SetupMigrationInventory\n\t\tmigrationsUp        Migrations'],
  ['txRunner := func(b []byte)', 'txRunner := func(contentText string)'],
  ['mb.migrationContent(mf, c, b, true)', 'mb.migrationContent(mf, c, []byte(contentText), true)'],
  ['\terr := mb.findMigrations(dir, txRunner)', `	if inventory := mb.setupInventory; inventory != nil {
		mb.setupInventory = nil
		if err := mb.loadSetupMigrations(inventory, txRunner); err != nil {
			return nil, err
		}
		return mb, nil
	}

	err := mb.findMigrations(dir, txRunner)`],
  ['runner func([]byte) func(m Migration, c *pop.Connection) error', 'runner func(string) func(m Migration, c *pop.Connection) error'],
  ['mf.Runner = runner(content)', 'mf.Runner = runner(mf.Content)'],
]);

await edit('persistence/sql/persister.go', [
  [`	m, err := popx.NewMigrationBox(
		fsx.Merge(append([]fs.FS{Migrations, networkx.Migrations}, o.extraMigrations...)...),
		c, logger,
		popx.WithGoMigrations(slices.Concat(gomigrations.All, o.extraGoMigrations)),
	)`, `	goMigrations := popx.WithGoMigrations(slices.Concat(gomigrations.All, o.extraGoMigrations))
	var m *popx.MigrationBox
	var err error
	if len(mapiSetupMigrations.Up) > 0 && c.Dialect.Name() == "postgres" && len(o.extraMigrations) == 0 && len(o.extraGoMigrations) == 0 {
		m, err = popx.NewMigrationBox(nil, c, logger, goMigrations, popx.WithSetupMigrationInventory(&mapiSetupMigrations))
	} else {
		m, err = popx.NewMigrationBox(
			fsx.Merge(append([]fs.FS{Migrations, networkx.Migrations}, o.extraMigrations...)...),
			c, logger, goMigrations,
		)
	}`],
]);

await edit('oryx/configx/koanf_schema_defaults.go', [
  ['\tkeys []jsonschemax.Path', '\tkeys []jsonschemax.Path\n\tsetup func() map[string]interface{}'],
  ['\tkeys, err := getSchemaPaths(rawSchema, schema)', `	if defaults := mapiSetupDefaults(rawSchema); defaults != nil {
		return &KoanfSchemaDefaults{setup: defaults}, nil
	}
	keys, err := getSchemaPaths(rawSchema, schema)`],
  ['\tvalues := map[string]interface{}{}', `	if k.setup != nil {
		return k.setup(), nil
	}
	values := map[string]interface{}{}`],
]);
await edit('oryx/configx/schema_cache.go', [
  ['func getSchema(ctx context.Context, schema []byte)', `// MapiBuildSchemaDefaults regenerates the stock schema defaults for the local
// build-time check without consulting the generated static defaults.
func MapiBuildSchemaDefaults(ctx context.Context, raw []byte) (map[string]interface{}, error) {
	schema, err := getSchema(ctx, raw)
	if err != nil {
		return nil, err
	}
	keys, err := getSchemaPaths(raw, schema)
	if err != nil {
		return nil, err
	}
	return (&KoanfSchemaDefaults{keys: keys}).Read()
}

func getSchema(ctx context.Context, schema []byte)`],
]);

await cp(join(here, 'setup-migration-cache.go.in'), join(source, 'oryx/popx/mapi_setup_migrations.go'));
await writeFile(join(source, 'oryx/configx/mapi_setup_defaults_generated.go'),
  'package configx\nfunc mapiSetupDefaults([]byte) func() map[string]interface{} { return nil }\n');
await writeFile(join(source, 'persistence/sql/mapi_setup_migrations_generated.go'),
  'package sql\nimport "github.com/ory/x/popx"\nvar mapiSetupMigrations popx.SetupMigrationInventory\n');
await writeFile(join(source, 'persistence/sql/mapi_setup_migrations_build.go'), `//go:build !wasm

package sql

import "github.com/ory/x/popx"

func MapiSetupInventoryForBuild() popx.SetupMigrationInventory {
	return mapiSetupMigrations
}
`);
await mkdir(join(source, 'cmd/mapi-setup-cache'));
await cp(join(here, 'generate-setup-cache.go.in'), join(source, 'cmd/mapi-setup-cache/main.go'));
