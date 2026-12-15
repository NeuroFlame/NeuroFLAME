# @neuroflame/vault

## 1.2.0

### Minor Changes

- Add dark mode and a run status indicator with a shortcut to local error results. Detect stale or rejected edge sessions and exit cleanly instead of continuing silently. Upgrade the central API to Express 5 and refresh GraphQL, Mongoose, TypeScript, and other service dependencies. Apply security hardening and fix password reset and Singularity CI issues.

## 1.1.1

### Patch Changes

- Improve desktop session restoration, computation downloads, and multi-client production profiles. Harden runtime errors and update service dependencies. Add production deployment from published release tags.

## 1.1.0

### Minor Changes

- Add vault-operator-controlled redacted or detailed computation error disclosure.
- Validate terminal computation-error artifacts with strict schema, path, safety, and size checks before reporting them centrally.
- Attribute hosted computation failures to the failing vault while preserving redacted defaults and ordinary participant behavior.

## 1.0.2

### Patch Changes

- vault hotfix

## 1.0.1

### Patch Changes

- Publish the vault federated client as a global CLI package with systemd template support.
