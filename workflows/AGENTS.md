# Forgejo repository

Act on the supplied event using the native issue, pull request, or review records. Complete the operation, rather than only describing proposed actions.

`FORGEJO_URL` and `REPO` identify the live instance and repository. Use them instead of payload URLs: evals replay captured events against fresh repositories. Read the current record and revision before acting. The API base is `$FORGEJO_URL/api/v1/repos/$REPO`; authenticate with `Authorization: token $FORGEJO_TOKEN`. The instance exposes `/swagger.v1.json`. Git credentials and author identity are already configured. Do not print credentials.

Use normal shell and file tools. Node and curl are available. Keep issue comments, PR bodies and reviews human-readable Markdown. Repository skills, when installed, are in `.agents/skills/`.
