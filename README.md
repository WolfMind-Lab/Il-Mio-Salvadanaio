# Il Mio Salvadanaio — v24

## Aggiornamenti
- Le spese supportano pagamenti parziali multipli con importo, data e nota facoltativa.
- Ogni spesa mostra quota personale, totale già pagato e residuo aggiornato automaticamente.
- Lo storico dei pagamenti è consultabile nella scheda della singola spesa; un singolo pagamento può essere annullato senza eliminare l'intera spesa.
- Le spese parzialmente pagate restano incluse nello scadenzario e nelle previsioni per il solo importo residuo.
- I vecchi dati sono compatibili: le spese precedentemente segnate come pagate vengono considerate saldate anche senza uno storico dettagliato.
- Archivio locale e chiave di memorizzazione invariati: i dati già presenti sul dispositivo vengono conservati.

## Esempio: rimborso a papà
Per una spesa con quota personale di 50 €, registra un pagamento di 10 €, poi uno di 20 €. L'app mostrerà 30 € pagati e 20 € residui. Registra il saldo finale quando consegni gli ultimi 20 €.

## Dati e backup
- Il registro resta locale nel browser del dispositivo e non sincronizza automaticamente altri telefoni.
- Esporta regolarmente un backup JSON e conservalo in File/iCloud Drive.
- Prima di ripristinare, esporta il registro attuale: l'importazione sostituisce i dati presenti.
- Non cancellare i dati di Safari senza aver prima salvato un backup.

## Installazione
Pubblicare tutti i file su hosting HTTPS. Su iPhone, aprire il sito con Safari > Condividi > Aggiungi alla schermata Home. Dopo l'aggiornamento, riaprire la PWA con connessione internet per scaricare i nuovi file.


## Versione 25 — Ordini e abbonamenti ricorrenti
- Ricerca ordini tramite codice o riferimento.
- Spese occasionali e abbonamenti ricorrenti in aree separate.
- Scadenza mensile automatica con giorno ufficiale configurabile.
- Registrazione di importo e data effettivi del rinnovo/ricarica, anche quando inferiori all'importo previsto.
- Migrazione delle vecchie voci di abbonamento senza cambiare la chiave dei dati locali.


## Versione 26 – rinnovi mensili e ricerca ordini

- Ricerca ordini Scalapay tramite codice, ignorando spazi, trattini, cancelleti e differenze tra maiuscole/minuscole.
- Spese occasionali e abbonamenti ricorrenti restano in sezioni distinte.
- Le scadenze degli abbonamenti sono generate mese per mese usando il giorno ufficiale impostato.
- Ogni rinnovo/ricarica registra importo realmente pagato, data effettiva e nota; sono consentite più ricariche nello stesso periodo.
- Migrazione più robusta delle vecchie voci ricorrenti, anche quando l'archivio contiene già una lista abbonamenti.
- Le voci Very Mobile vengono classificate come Telefonia; l'abbonamento Kyma autobus come Trasporti quando riconoscibile. Le multe Kyma restano spese occasionali.
