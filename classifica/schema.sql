-- La classifica condivisa dei giochi del Polpo civico. Niente indirizzi IP, niente email:
-- solo un codice casuale del giocatore (creato nel suo browser), un nome inventato, la regione se scelta, i punti.
CREATE TABLE IF NOT EXISTS giornate (
  gioco TEXT NOT NULL, giorno TEXT NOT NULL, giocatore TEXT NOT NULL,
  nome TEXT NOT NULL, regione TEXT NOT NULL DEFAULT '', punti INTEGER NOT NULL, quando TEXT NOT NULL,
  PRIMARY KEY (gioco, giorno, giocatore)
);
CREATE TABLE IF NOT EXISTS migliori (
  gioco TEXT NOT NULL, giocatore TEXT NOT NULL,
  nome TEXT NOT NULL, regione TEXT NOT NULL DEFAULT '', punti INTEGER NOT NULL, quando TEXT NOT NULL,
  PRIMARY KEY (gioco, giocatore)
);
CREATE INDEX IF NOT EXISTS giornate_classifica ON giornate (gioco, giorno, punti DESC);
CREATE INDEX IF NOT EXISTS migliori_classifica ON migliori (gioco, punti DESC);
CREATE INDEX IF NOT EXISTS giornate_giocatore ON giornate (giocatore);
CREATE INDEX IF NOT EXISTS migliori_giocatore ON migliori (giocatore);
-- Le Ottiadi del cittadino: il totale di tutti i giochi (voti da 0 a 100 l'uno) e quello dell'edizione della settimana.
-- Si ricalcolano da migliori e giornate a ogni partita: il browser non manda mai un totale.
CREATE TABLE IF NOT EXISTS generale (
  giocatore TEXT NOT NULL PRIMARY KEY,
  nome TEXT NOT NULL, regione TEXT NOT NULL DEFAULT '', punti INTEGER NOT NULL, giochi INTEGER NOT NULL, quando TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settimane (
  settimana TEXT NOT NULL, giocatore TEXT NOT NULL,
  nome TEXT NOT NULL, regione TEXT NOT NULL DEFAULT '', punti INTEGER NOT NULL, giochi INTEGER NOT NULL, quando TEXT NOT NULL,
  PRIMARY KEY (settimana, giocatore)
);
CREATE INDEX IF NOT EXISTS generale_classifica ON generale (punti DESC);
CREATE INDEX IF NOT EXISTS settimane_classifica ON settimane (settimana, punti DESC);
CREATE INDEX IF NOT EXISTS settimane_giocatore ON settimane (giocatore);
