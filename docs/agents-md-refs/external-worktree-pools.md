# External Worktree Pools

The create composer arms a speculative detached checkout below the workspace root's `.orca-preparing/` and moves it into place when the create is submitted. A repository whose `git worktree add` is served by an external warm pool, a Git wrapper that hands out already-installed worktrees, would lose its pool on every prepared create, so it can opt out:

```sh
git -C /path/to/repo config --local orca.worktreeCreatePreparation false
```

- **Effect**: Orca arms no preparation for that repository, and a new-branch create records `prepared_checkout: miss` with `prepared_checkout_miss_reason: disabled`, then takes the ordinary `git worktree add --no-track -b` the wrapper serves. Sparse and existing-branch creates never use a preparation.
- **When it is read**: with the repository's own Git (native or WSL), when arming and before claiming. A checkout armed before the opt-out is never claimed; its TTL cleanup removes it.
- **Defaults**: unset means enabled. A value Git cannot read as a boolean, or a read that fails or times out, skips preparation for that attempt, which is only an optimization; the ordinary create still reports real Git errors.
- **Scope**: SSH repositories and folder workspaces never use this local preparer.
- **Undo**: `git -C /path/to/repo config --local --unset orca.worktreeCreatePreparation`.

Both checks live in `src/main/workspaces/creation/preparation/worktree-create-preparation.ts`, with the read in `src/main/git/worktrees/creation/worktree-preparation-policy.ts`. Keep them when preparation changes: `worktree-preparation-opt-out.test.ts` fails if either is lost.
