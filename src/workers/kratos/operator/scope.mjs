export const operatorScopeFields = ['projectId', 'orgId', 'database', 'origin', 'objectName', 'generation', 'schemaId', 'schemaVersion'];

const names = ['projectId', 'orgId', 'database', 'origin', 'objectName', 'schemaId'];
const number = value => Number.isSafeInteger(value) && value > 0;

export function validOperatorScope(scope) {
  if (!scope || names.some(name => typeof scope[name] !== 'string' || !scope[name] || scope[name].length > 512) ||
      !number(scope.generation) || !number(scope.schemaVersion)) return false;
  try {
    const url = new URL(scope.origin);
    return url.protocol === 'https:' && url.origin === scope.origin;
  } catch { return false; }
}

export function sameOperatorScope(left, right) {
  return validOperatorScope(left) && validOperatorScope(right) &&
    operatorScopeFields.every(field => left[field] === right[field]);
}
