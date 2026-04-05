# PathQuest Backend

This is the Node.js/Express backend for the PathQuest project.

## Requirements
- Node.js (v14 or later)
- MongoDB Atlas account (for cloud deployment)

## Setup
1. Inside the `backend` folder, run `npm install`.
2. Create or edit the `.env` file and replace `<username>`, `<password>`, and `cluster0.mongodb.net` with your MongoDB Atlas credentials.
3. Start the server with `npm start`.

## Key Features
- **CRUD for Nodes:** Manage locations/QR nodes.
- **Search Logic:** Search for nodes by name.
- **Scan Logic:** Handles sequence-based scoring (Negative and Positive bonuses).
- **JSON Backup:** Download all data as a `backup.json` file.

## Sequence-Based Scoring Logic
The `POST /api/scan` endpoint:
- Checks the `studentId`.
- Fetches the `nodeId` from the database.
- Checks the `scanHistory` of the user.
- If the current node scanned has a rule for the previous node scanned, it adds/subtracts points accordingly!
- Updates the score and history in MongoDB.
