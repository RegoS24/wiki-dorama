# Wiki Dorama: automatic static publication

The production server reads `vps-static-release.json` from the dedicated `deploy/vps-approved` branch every five minutes. It never runs code from GitHub after the one-time reviewed installer. The manifest references an immutable source revision and verifies SHA-256 on every changed file. Only static public CSS/JS and supported image/font assets, the root HTML and the poster worker are eligible. No backend, database, uploads, media files, administrator bundle or system settings are included. Files removed from a release are not deleted from VPS. If a changed file has been manually altered or the current index differs, the publish fails closed.

## Initialize

Run the reviewed pinned `publish.py install` as root once via the existing VPS console. It requires the already deployed exact baseline. The installer will create a narrowly isolated systemd service and timer, then test the baseline. Its expected output is `WIKI_AUTOPUBLISH_OK <revision>`. Check logs via `journalctl -u wiki-dorama-autopublish.service`; stop future releases with `systemctl disable --now wiki-dorama-autopublish.timer`.

## Each subsequent tested release

1. Prepare and test a clean source revision; the user-approved content remains unchanged until ready. Run `npm test` and verify the build. Do not execute protected audiovisual content.
2. Use `python3 generate_manifest.py /path/to/clean/source > vps-static-release.json` from the reviewed helper directory. Only publish the manifest after the exact revision is tested and approved for release. Update `deploy/vps-approved` using a fast-forward with expected current SHA. Do not overwrite another publisher's work.
3. The server polls this branch automatically. Verify the public release marker and interface, then fast-forward the project main if needed. No manual VNC command. Update private admin and VK according to their existing separate publishing workflow. Changes to backend/database and external player functionality are intentionally not auto-installed and require a separately reviewed migration. 

The local tests cover happy path, unchanged release, corrupt download, local edits, rollback on failure, traversal/symlink rejection, and inconsistent manifest. To run: `python3 test_publish.py`. The cloud fixture does not test the actual VPS systemd installation, which must be confirmed on the server.
