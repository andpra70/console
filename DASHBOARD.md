# Dashboard della console

La scheda aggiorna la sezione aperta ogni 5 secondi. Pausa sospende il timer,
Aggiorna richiede una lettura singola. Cambiando scheda o nascondendo la pagina
si interrompono le richieste. I grafici usano fino a 60 campioni effettivi,
raccolti su Status, Memoria, Network e Health negli ultimi 5 minuti.

## Origine dei dati

Il server esegue programmi Linux con argomenti fissi e legge i contatori di
/proc e /sys. Status riporta le risorse fisiche esposte dal kernel. In Docker
le quote cgroup sono mostrate separatamente. Utenti, processi, rete e mount
riflettono il namespace della console. Le sessioni OIDC e le shell PTY della
console non sono registrate in utmp o wtmp. Health confronta le misurazioni
con le soglie indicate nella tabella.

Le sezioni dei registri mostrano al massimo 150 eventi recenti. I percorsi di
lettura si impostano nell’ambiente del backend, per esempio in .env con
localrun.sh. I nomi predefiniti sono:

| Variabile | File |
| --- | --- |
| CONSOLE_SYSLOG | /var/log/syslog, poi journalctl se disponibile |
| CONSOLE_ACCESS_LOG | /var/log/nginx/front-controller-access.log |
| CONSOLE_WTMP | /var/log/wtmp |
| CONSOLE_UTMP | utmp predefinito di who |

Il server non riceve percorsi o comandi dal browser. I registri devono essere
leggibili dall’utente del servizio. Il formato Nginx compatto della console
registra solo IP, metodo, percorso e stato HTTP.

## Stack front-controller

Nel Compose condiviso, Nginx scrive nel proprio container. Il file
docker-compose.dashboard.yml è un override da applicare **nella directory
del front-controller**, insieme al Compose dello stack. Condivide un volume
per i log del gateway e monta il singolo file syslog in sola lettura.
Per un host con syslog testuale:

```bash
export CONSOLE_SYSLOG_HOST=/var/log/syslog
export CONSOLE_SYSLOG_GID="$(stat -c %g "$CONSOLE_SYSLOG_HOST")"
export COMPOSE_FILE="docker-compose.yml:../app/console/docker-compose.dashboard.yml"
docker compose config -q
docker compose up -d --no-deps front-controller front-controller-console
```

Adatta il percorso dell’override se le directory sono diverse. Conserva
COMPOSE_FILE e i parametri del registro anche per i successivi aggiornamenti
dello stack. Il primo avvio del volume Nginx raccoglie i nuovi accessi.
La console monta il volume in sola lettura e non richiede il socket Docker.
Se il sistema usa soltanto journald, predisponi un file syslog esportato
dal sistema e imposta CONSOLE_SYSLOG_HOST sul file. Se la rotazione sostituisce
l'inode del file syslog montato, ricrea il servizio console per riaprire il bind.
