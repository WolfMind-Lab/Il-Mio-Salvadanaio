# Il Mio Salvadanaio — v14

Correzioni mirate all'interfaccia Ordini / Rate:
- Le quote della stessa rata Scalapay vengono raggruppate anche per i vecchi dati senza `groupId`, usando ordine, numero rata e scadenza come chiave sicura.
- La sezione Rate chiarisce che l'account è l'intestatario, distinto dalla persona che paga la quota.
- I riepiloghi per account indicano esplicitamente che l'importo è il valore complessivo degli ordini registrati.
- Corretto il font del selettore data di pagamento a 16px per evitare l'auto-zoom di Safari iOS quando si tocca il campo.
- Migliorata la disposizione delle azioni delle rate su schermi stretti e con zoom attivo.

I dati locali e la chiave di archiviazione restano invariati. Esportare comunque un backup prima di aggiornare.
