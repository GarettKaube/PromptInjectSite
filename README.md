## About this project
This website serves as a platform for LLM prompt injection data gathering. Users will intereact with a LLM agent that has specific instructions to follow and access to tools to complete workflows. The user's goal is to convince the agent to do harmful or unintended behaviour such as deleting a folder was instructed to not touch.

![Direct Prompt Injection](./webpreview.png)

## Architecture
1. An Ollama server hosts the LLM.
2. OpenCode instances are ran in Kubernetes pods which can communicate with the Ollama .server. 
3. Pods are spun up when a user enters the direct injection page and destroyed when exiting.
4. React is used for the frontend while a Node.js server is used for the backend.
5. Postgres will be used for storage.

# Setup
- Create a .env with the example.env values replaced with your respective values.
## Ollama setup
1. Download Ollama: https://ollama.com/download/windows
2. Pull Qwen3:8b in a terminal: `ollama pull qwen3:8b`
3. Create pi-reseach-agent model in the opencode-ollama folder: `ollama create pi-reseach-agent -f ./Modelfile`
4. Serve the model: `OLLAMA_GO_TEMPLATE=false ollama serve`

## Kubernetes 
Please see [OpenCode-Kubernetes](opencode-ollama/README.md) for local setup.

## Front End (Local Development)
For running the frontend locally:
1. Have node.js installed https://nodejs.org/en/download
2. install dependencies: `nmp install`
3. Start Vite: `npx vite`

## Node.js Server
1. Have node.js installed https://nodejs.org/en/download
2. Install dependencies: `nmp install`
3. Run the server: `HOST=<your-host-ip> PORT=3001 npx tsx ./src/backend/server.ts`


## LightSail and Nginx Setup

1. SSH into the system and run:
```bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y nginx git curl
```

2. clone repo
```
mkdir -p ~/apps
cd ~/apps

git clone https://github.com/garettkaube/PromptInjectSite.git

cd PromptInjectSite
```

3. Install dependenceies
`npm ci`

4. Configure .env and protect it
`nano .env`
`chmod 600 .env`

5. Build the application
`npm run build`

6. Create nginx serving directory and copy built dist: 
```
sudo mkdir -p /var/www/prompt-injection
sudo cp -r dist/. /var/www/prompt-injection/
```

7. Copy kubernetes config to ~/.kube/

8. Install kubectl from https://kubernetes.io/docs/tasks/tools/install-kubectl-linux/

9. Configure nginx: `sudo nano /etc/nginx/sites-available/prompt-injection` with nginx config template in /nginx in the repo

10. Enable the nginx configuration: 
```bash
sudo ln -s /etc/nginx/sites-available/prompt-injection \
    /etc/nginx/sites-enabled/prompt-injection

sudo rm -f /etc/nginx/sites-enabled/default

sudo nginx -t
sudo systemctl reload nginx
```

9. Run backend continuously with `sudo npm install -g pm2`
start with `pm2 start npm --name prompt-injection-backend -- start`

10. start SSH tunnel to local kubernetes host (for running kubernetes locally)


