package pagination

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
)

type Cursor struct {
	ID    string
	NID   string
	Scope string
}

// A reactor processes calls synchronously. Both values are set on every request.
var project, filter string

func SetProject(p string) { project = p; filter = "" }
func SetFilter(actor string, status int32) {
	filter = fmt.Sprintf("%d:%s:%d", len(actor), actor, status)
}
func scope() string { return fmt.Sprintf("%d:%s:%s", len(project), project, filter) }
func EncodeCursor(key [32]byte, id, nid string) (string, error) {
	if id == "" {
		return "", nil
	}
	if nid == "" || project == "" {
		return "", errors.New("missing cursor scope")
	}
	block, err := aes.NewCipher(key[:])
	if err != nil {
		return "", err
	}
	aead, err := cipher.NewGCM(block)
	if err != nil {
		return "", err
	}
	nonce := make([]byte, aead.NonceSize())
	if _, err = io.ReadFull(rand.Reader, nonce); err != nil {
		return "", err
	}
	payload, err := json.Marshal(Cursor{ID: id, NID: nid, Scope: scope()})
	if err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(aead.Seal(nonce, nonce, payload, []byte("mapi-talos-cursor-v1"))), nil
}
func DecodeCursor(keys [][32]byte, token string) (*Cursor, error) {
	if token == "" {
		return nil, nil
	}
	raw, err := base64.RawURLEncoding.DecodeString(token)
	if err != nil {
		return nil, errors.New("invalid cursor")
	}
	for _, key := range keys {
		block, err := aes.NewCipher(key[:])
		if err != nil {
			continue
		}
		aead, err := cipher.NewGCM(block)
		if err != nil || len(raw) < aead.NonceSize() {
			continue
		}
		n := aead.NonceSize()
		payload, err := aead.Open(nil, raw[:n], raw[n:], []byte("mapi-talos-cursor-v1"))
		if err != nil {
			continue
		}
		var c Cursor
		if json.Unmarshal(payload, &c) == nil && c.ID != "" && c.NID != "" && project != "" && c.Scope == scope() {
			return &c, nil
		}
	}
	return nil, errors.New("invalid cursor")
}
func ValidatePageSize(n int32) int32 {
	if n <= 0 {
		return 50
	}
	if n > 1000 {
		return 1000
	}
	return n
}
