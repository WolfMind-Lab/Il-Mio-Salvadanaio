# Il Mio Salvadanaio — v16

Correzione ripartizione manuale delle rate SOGET / Comune:
- Modificando la quota Lucia, la quota Papà viene aggiornata in tempo reale come differenza rispetto al totale rata.
- Modificando la quota Papà, viene aggiornata in tempo reale la quota Lucia.
- Modificando il totale rata, viene ricalcolata la quota residua di Papà sulla base della quota Lucia.
- Il riepilogo segnala immediatamente se le quote coincidono con il totale.
- Una rata modificata manualmente viene contrassegnata come ripartizione manuale (`splitManual`) e non viene sovrascritta dalla ripartizione automatica delle rate successive.
- Le rate non modificate manualmente continuano a usare la proporzione ricavata dalle rate completamente pagate.
- Dati locali e chiave di archiviazione invariati.
