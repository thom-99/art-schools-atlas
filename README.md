# Atlante del design

Apri **Atlante.html** nel browser. Il file contiene l’interfaccia, il catalogo e i confini geografici. Funziona anche copiato da solo. La pagina principale **index.html** contiene la stessa versione completa. Per modificare la struttura della pagina usa **template.html**.

## Consultazione

- Seleziona un segnaposto o una scuola, poi apri un corso. A Milano il segnaposto apre le quattro scuole. Sulla mappa puoi usare le frecce e i tasti + e −.
- In **Mappa** il filtro per disciplina è sospeso. Le scelte tornano attive in **Elenco**, **Calendario** e **Confronta**. La ricerca sulla mappa considera solo scuola, città, corso e titolo.
- Usa **Internazionalità** sulla mappa o **Filtri → Scuola** per impostare il minimo di stelle. Puoi anche colorare la mappa in base alla stima oppure ordinare le scuole per media decrescente. Le schede spiegano gli indicatori e rimandano alle fonti. Le stelle sono stime redazionali arrotondate, basate su dati di anni e ambiti diversi.
- Con **Confronta** puoi affiancare fino a quattro corsi. Il calendario distingue il giorno della domanda dalla consegna dei documenti, se la scuola pubblica date diverse.
- **Condividi** copia il collegamento alla ricerca. Un indirizzo locale è valido solo dove il file si trova allo stesso percorso. In **Atlante.html**, usa **Salva ricerca HTML** per trasferire la copia con la selezione incorporata. Il file include l’intero catalogo.
- Su un server statico il link è riutilizzabile da chi ha accesso allo stesso sito. Il progetto non configura autenticazione e non pubblica dati. Per un’anteprima riservata occorre un host con accesso limitato.

## Stato dei dati

Il prototipo considera l’ingresso 2027. Comprende 44 sedi e 55 corsi nei 14 Paesi previsti. In Italia sono presenti 18 corsi in 9 sedi. Le sedi IED sono conteggiate separatamente. In **Metodo** trovi la copertura, i casi aperti e i criteri di valutazione. Nella vista Elenco la ricerca di esempio in Spagna e Portogallo restituisce zero risultati nel campione. Per provare il confronto con un limite di 3.000 € annui seleziona invece Finlandia e Svezia, poi Grafica.

Il censimento nazionale e la verifica integrale di titoli, percorsi linguistici e requisiti sono da completare. Le date non confermate non vengono ripetute automaticamente l’anno successivo. Le tariffe possono riferirsi all’ultimo anno disponibile. Per la candidatura fa fede il bando ufficiale. Le prove raccolte non bastano per pubblicare punteggi accademici.

## Manutenzione

Le fonti modificabili sono in `data/`.

- `edition.json` contiene anno, data di consultazione e casi esaminati.
- `schools.json` identifica ciascuna scuola e la sua sede. Il campo `international` contiene in ordine comunità, inglese, scambi e progetti esteri. Per ogni indicatore usa `score` da 1 a 5, `url` e `note` oppure `null` se manca una prova. La media richiede almeno tre indicatori. Aggiorna il punteggio per l’offerta in inglese quando cambia il numero di corsi censiti. `locations.json` contiene città, codice Paese ISO a tre lettere, coordinate e costi mensili.
- `courses.json` contiene offerta, fonti, requisiti e rette. Gli intervalli sono coppie minimo e massimo in euro. Omettere gli importi ignoti. Inserire zero solo se documentato. Il campo `status` segue l’ordine della specifica da 0 a 3. Usare `entryYears` per distinguere le edizioni disponibili.
- `cycles.json` collega corso e anno di ingresso a un bando. Ogni evento usa una data ISO, un tipo e, quando disponibili, orario con fuso, turno e URL specifico. Per associare le finestre usare “Apertura” e “Domanda” con lo stesso turno. Le schede ammettono una data di verifica `checked` specifica.
- `europe.json` contiene confini semplificati da [Natural Earth](https://www.naturalearthdata.com/), in pubblico dominio. Le coordinate sono longitudine e latitudine. [Leaflet 1.9.4](https://leafletjs.com/) viene caricato da unpkg con verifica di integrità. In assenza di rete restano disponibili la mappa vettoriale locale e i comandi di navigazione. Non vengono richieste tessere cartografiche esterne.

Dopo le modifiche rigenera `catalog.js`, `index.html` e `Atlante.html` con Python 3 e verifica i dati con Node.js.

```sh
python3 build.py
node test.cjs
```

Per le simulazioni facoltative dell’interfaccia esegui `node test-ui.mjs` con il pacchetto di sviluppo happy-dom disponibile oppure con la variabile HAPPY_DOM impostata sul percorso assoluto del suo modulo. Le simulazioni coprono selezioni, calendario, confronto, condivisione e riapertura a 1440 e 390 pixel. Il collaudo visivo in un browser reale resta da fare.
