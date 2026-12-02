EZAM / CricDraft v1.3
=====================
WINDOWS: Extract the entire ZIP. Open the ezam-v04 folder and double-click START EZAM.bat. Keep its black window open. It starts Node on a free port and opens the browser automatically. If not, copy the exact http://127.0.0.1:PORT address it prints. Requires Node.js LTS (18+), no npm install necessary.
Manual start: npm start from the project folder; visit http://127.0.0.1:3000.

The site opens with a practice mathematics paper. Type CRICDRAFT124 into an answer field to open CricDraft (an Easter egg, not an authentication system). Use during permitted free time.

Multiplayer: create a public or private room, or join by room code. Each human chooses a unique IPL franchise before readying up. Two human players minimum. All ten IPL teams have an initial 130.0 Cr purse and empty squads. Unclaimed teams can be AI-controlled (default; host can uncheck at room creation). The auction contains the 250 names from the supplied screenshots, including overseas and original captain flags. Players are released into a randomly ordered auction pool; no retentions. Game-defined opening prices are 2 Cr for first three listed players on each source team and 0.5 Cr for the others. Bids rise by 0.5 Cr. Each bid resets the 20 second clock. Pass is final for each lot. Squad limit is 25. Player roles and official prices were not supplied, so IPL lots show source team and overseas status instead. WCL retains the prior sample pool and 120 Cr purse. No match simulation yet.

Online: deploy the contents of this project folder as a Node Web Service (e.g. Render), with build command npm install and start command npm start. PORT is supplied by the host. All players must visit the same deployed URL; localhost on two separate computers is not shared. ezam.net must be registered and connected separately. Rooms and game state are stored in memory and will disappear on server restart; this is a prototype and not an authenticated production service.

Browser title: EZAM(PRACTISE TEST), including during gameplay. To deploy, upload the project contents (package.json, server.js, ipl.js and public folder) to the root of a GitHub repository, then create a Render Node web service connected to that repository. Use npm install and npm start. Once the public URL works, verify ownership in Google Search Console and request indexing. Google controls its displayed title and indexing.


MADE BY ETHAN BOCK
