# console

### Containers Docker

La voce **Dashboard → Containers** apre l’elenco dei container con `docker stats`
aggiornato ogni 5 secondi e azioni **Stop**, **Riavvia** e **Dettaglio**.
Il dettaglio si apre in una finestra modale, chiudibile anche con Escape,
con le viste **Stat**, **Log**, **Files** e **Terminale**. Le azioni in corso
mostrano avanzamento ed eventuali errori; al termine la lista viene aggiornata.

Files consente la navigazione delle cartelle e l’anteprima dei file di testo
UTF-8 fino a 256 KiB, in sola lettura. Files e terminale richiedono un container
in esecuzione con `/bin/sh`; il terminale richiede anche Bun >= 1.3.8.
I log mostrano le ultime 300 righe stdout/stderr. Restano disponibili le viste
di stato, processi ed eventi dell’ultima ora, mount e volumi, reti e porte,
limiti e parametri. I valori delle variabili d’ambiente non vengono restituiti
dall’API.

L’immagine include il client Docker. Per collegare il daemon dell’host:

```sh
export CONSOLE_DOCKER_GID=$(stat -c '%g' /var/run/docker.sock)
docker compose -f docker-compose.yml -f docker-compose.containers.yml up -d --build
```

Il socket consente il controllo del daemon Docker: abilitarlo soltanto per
l’account amministratore autorizzato alla console. Senza socket o permessi,
la sezione mostra un errore esplicito. Per l’esecuzione locale servono il client
`docker` nel PATH e l’accesso al daemon da parte dell’utente del backend.
Le API e il WebSocket usano la base della console, anche sotto `/console/`;
in sviluppo Vite li inoltra al backend come gli altri strumenti.
