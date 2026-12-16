# CapacityMatch (MERN)

## One-time setup
1. Install Node.js (LTS) from nodejs.org.
2. Open `server/.env` and replace PASTE_YOUR_ATLAS_CONNECTION_STRING_HERE with your
   MongoDB Atlas string, e.g.
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/capacity_match?retryWrites=true&w=majority
   (no quotes, no < > brackets; Atlas > Network Access must allow your IP, e.g. 0.0.0.0/0)
3. In this folder run:   npm run install-all

## Run (starts API and website together)
    npm run dev
Open http://localhost:5173

Expected terminal output: "MongoDB connected" and "Server on :5000".

## Run separately (two terminals)
    cd server && npm run dev
    cd client && npm run dev
