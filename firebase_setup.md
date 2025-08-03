# Firebase Setup Guide

1. Go to https://console.firebase.google.com and create a new project.
2. Enable Firestore Database and Authentication (Google Sign-In).
3. In Firestore, create the following collections:
   - `buildings` — import from `sample_data/buildings.json`
   - `bots` — import from `sample_data/bots.json`
4. Apply the rules from `firebase.rules` in the Firestore Rules tab.
5. Create a `.env.local` file using `.env.local.example` for Firebase config.
