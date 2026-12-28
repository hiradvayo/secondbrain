# SecondBrain __VERSION__

An early version: accounts, invitations, the library with a rich text editor, tags, favorites and both
languages work. **Search, file uploads and the AI assistant are not built yet.**

## Run the server

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and start it.
2. Unzip this folder, then:
   - **Windows:** double-click `start.bat`
   - **Mac:** in Terminal, run `sh start.sh` inside the folder
   - **Linux:** `sh start.sh`
3. Open the invitation link it prints and create your account.

The first run downloads the app. Including the AI downloads about 5 GB more. The AI engine is installed
ready for the assistant, which **does not use it yet**, so you can safely say no.

## Use it from your phone

1. In `.env` set `BIND_ADDRESS=0.0.0.0`, and `PUBLIC_URL=http://YOUR-COMPUTER-IP:8080`.
2. Run the start script again.
3. Install the APK on your Android phone and enter `YOUR-COMPUTER-IP:8080`.

Both must be on the same network. That connection is **not encrypted**: use it only on a network you
trust. Never forward this port to the internet without HTTPS in front of it.

## Good to know

- Stop: `docker compose down`. Your data stays. `docker compose down --volumes` deletes it.
- Invite more people: **Settings → Invitations**.
- On a Mac, AI inside Docker cannot use the graphics chip and is slow. If you have
  [Ollama](https://ollama.com) installed, add `OLLAMA_BASE_URL=http://host.docker.internal:11434` to `.env`.
