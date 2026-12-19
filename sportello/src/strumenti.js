// Scritto da scripts/sportello-strumenti.py: non modificare a mano.
// Gli strumenti dello sportello della home, nell'ordine che decide i pareggi.

import s_isee from '../../isee/src/sportello.js';
import s_busta_paga from '../../busta-paga/src/sportello.js';
import s_malattia from '../../malattia/src/sportello.js';
import s_dichiarazione from '../../dichiarazione/src/sportello.js';
import s_pensione from '../../pensione/src/sportello.js';
import s_reversibilita from '../../reversibilita/src/sportello.js';
import s_fondo_pensione from '../../fondo-pensione/src/sportello.js';
import s_nascita from '../../nascita/src/sportello.js';
import s_disabilita from '../../disabilita/src/sportello.js';
import s_rsa from '../../rsa/src/sportello.js';
import s_imu from '../../imu/src/sportello.js';
import s_tari from '../../tari/src/sportello.js';
import s_lavori_casa from '../../lavori-casa/src/sportello.js';
import s_bollette from '../../bollette/src/sportello.js';
import s_mi_rimborsano from '../../mi-rimborsano/src/sportello.js';
import s_colf_badanti from '../../colf-badanti/src/sportello.js';
import s_comprare_casa from '../../comprare-casa/src/sportello.js';
import s_mutuo from '../../mutuo/src/sportello.js';
import s_partita_iva from '../../partita-iva/src/sportello.js';
import s_auto from '../../auto/src/sportello.js';
import s_universita from '../../universita/src/sportello.js';
import s_faccio_ricorso from '../../faccio-ricorso/src/sportello.js';
import s_cartelle from '../../cartelle/src/sportello.js';
import s_crediti from '../../crediti/src/sportello.js';
import s_chiedo_gli_atti from '../../chiedo-gli-atti/src/sportello.js';
import s_reclami_pa from '../../reclami-pa/src/sportello.js';
import s_disdette from '../../disdette/src/sportello.js';
import s_telemarketing from '../../telemarketing/src/sportello.js';
import s_amministratore_sostegno from '../../amministratore-sostegno/src/sportello.js';
import s_privacy from '../../privacy/src/sportello.js';
import s_patrocinio from '../../patrocinio/src/sportello.js';
import s_testamento from '../../testamento/src/sportello.js';
import s_identita_digitale from '../../identita-digitale/src/sportello.js';
import s_documenti from '../../documenti/src/sportello.js';
import s_residenza from '../../residenza/src/sportello.js';
import s_iscrizioni from '../../iscrizioni/src/sportello.js';
import s_soggiorno from '../../soggiorno/src/sportello.js';
import s_separazione from '../../separazione/src/sportello.js';
import s_permessi_edilizi from '../../permessi-edilizi/src/sportello.js';
import s_associazione from '../../associazione/src/sportello.js';
import s_concorsi from '../../concorsi/src/sportello.js';
import s_liste_attesa from '../../liste-attesa/src/sportello.js';
import s_sanita from '../../sanita/src/sportello.js';
import s_eredita from '../../eredita/src/sportello.js';
import s_voto from '../../voto/src/sportello.js';
import s_garanzia from '../../garanzia/src/sportello.js';
import s_lavori_fatti_male from '../../lavori-fatti-male/src/sportello.js';
import s_truffe from '../../truffe/src/sportello.js';
import s_denuncia from '../../denuncia/src/sportello.js';
import s_incidente from '../../incidente/src/sportello.js';
import s_infortunio from '../../infortunio/src/sportello.js';
import s_lavoro from '../../lavoro/src/sportello.js';
import s_banca from '../../banca/src/sportello.js';
import s_acqua from '../../acqua/src/sportello.js';
import s_debiti from '../../debiti/src/sportello.js';
import s_pignoramento from '../../pignoramento/src/sportello.js';
import s_affitto from '../../affitto/src/sportello.js';
import s_condominio from '../../condominio/src/sportello.js';
import s_vicini from '../../vicini/src/sportello.js';
import s_bilancio_comune from '../../bilancio-comune/src/sportello.js';
import s_progetti_comune from '../../progetti-comune/src/sportello.js';
import s_tasse from '../../tasse/src/sportello.js';
import s_appalti from '../../appalti/src/sportello.js';
import s_raccolte_firme from '../../raccolte-firme/src/sportello.js';
import s_eletti from '../../eletti/src/sportello.js';
import s_segnalazioni from '../../segnalazioni/src/sportello.js';
import s_strade from '../../strade/src/sportello.js';
import s_raccolta from '../../raccolta/src/sportello.js';
import s_rischi from '../../rischi/src/sportello.js';
import s_scuole from '../../scuole/src/sportello.js';
import s_alberi from '../../alberi/src/sportello.js';
import s_navigatore from '../../navigatore/src/sportello.js';
import s_mi_spetta from '../../mi-spetta/src/sportello.js';
import s_naspi from '../../naspi/src/sportello.js';
import s_per_te from '../../per-te/src/sportello.js';

export default [
  s_isee,
  s_busta_paga,
  s_malattia,
  s_dichiarazione,
  s_pensione,
  s_reversibilita,
  s_fondo_pensione,
  s_nascita,
  s_disabilita,
  s_rsa,
  s_imu,
  s_tari,
  s_lavori_casa,
  s_bollette,
  s_mi_rimborsano,
  s_colf_badanti,
  s_comprare_casa,
  s_mutuo,
  s_partita_iva,
  s_auto,
  s_universita,
  s_faccio_ricorso,
  s_cartelle,
  s_crediti,
  s_chiedo_gli_atti,
  s_reclami_pa,
  s_disdette,
  s_telemarketing,
  s_amministratore_sostegno,
  s_privacy,
  s_patrocinio,
  s_testamento,
  s_identita_digitale,
  s_documenti,
  s_residenza,
  s_iscrizioni,
  s_soggiorno,
  s_separazione,
  s_permessi_edilizi,
  s_associazione,
  s_concorsi,
  s_liste_attesa,
  s_sanita,
  s_eredita,
  s_voto,
  s_garanzia,
  s_lavori_fatti_male,
  s_truffe,
  s_denuncia,
  s_incidente,
  s_infortunio,
  s_lavoro,
  s_banca,
  s_acqua,
  s_debiti,
  s_pignoramento,
  s_affitto,
  s_condominio,
  s_vicini,
  s_bilancio_comune,
  s_progetti_comune,
  s_tasse,
  s_appalti,
  s_raccolte_firme,
  s_eletti,
  s_segnalazioni,
  s_strade,
  s_raccolta,
  s_rischi,
  s_scuole,
  s_alberi,
  s_navigatore,
  s_mi_spetta,
  s_naspi,
  s_per_te,
];
