# Skycheck — Local weather

[Hosted application](https://abid-hussain-tokyo.prosperousebony1025.chatgpt.site/apps/skycheck/)

## Local setup

Run Python 3 from this directory.

    python -m http.server 8000 --directory public --bind 127.0.0.1

Allow HTTPS requests to api.open-meteo.com and geocoding-api.open-meteo.com. Open-Meteo attribution is included. Check provider terms before commercial deployment.

Open http://127.0.0.1:8000/ in a current browser. Run servers locally for development. For independent production hosting provide HTTPS, request limits and appropriate access controls.

## Acceptance check

Find Tokyo and Osaka, select a result, switch units and test the offline fallback.

## Data

Saved on this device. Clearing browser data removes device-local records.

Fonts are bundled under public/OFL.txt.
