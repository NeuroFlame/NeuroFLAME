# edge-federated-client

## 1.9.2

### Patch Changes

- Show hidden files such as .neuroflame_error.json on the run results page again; they now open instead of returning a not-found error.

## 1.9.1

### Patch Changes

- Add an Open Results Folder button to the run results page. Stop failed-run results pages from requesting hidden internal files, which produced NotFoundError stack traces, and serve result files correctly when the data directory sits under a dot-folder. Add an opt-in production smoke test.

## 1.9.0

### Minor Changes

- Add dark mode and a run status indicator with a shortcut to local error results. Detect stale or rejected edge sessions and exit cleanly instead of continuing silently. Upgrade the central API to Express 5 and refresh GraphQL, Mongoose, TypeScript, and other service dependencies. Apply security hardening and fix password reset and Singularity CI issues.

## 1.8.1

### Patch Changes

- Improve desktop session restoration, computation downloads, and multi-client production profiles. Harden runtime errors and update service dependencies. Add production deployment from published release tags.

## 1.8.0

### Minor Changes

- Release NeuroFLAME with NVFlare 2.8 provisioning, unified federation port handling, application/API compatibility checks, and desktop automatic updates.

## 1.7.0

### Minor Changes

- vault access

## 1.6.0

### Minor Changes

- vault update

## 1.5.0

### Minor Changes

- consortium invite

## 1.4.0

### Minor Changes

- singularity release

## 1.2.0

### Minor Changes

- minor bump

## 1.1.0

### Minor Changes

- new release
- new release
