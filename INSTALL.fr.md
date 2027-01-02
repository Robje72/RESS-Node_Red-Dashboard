# Installer et mettre à jour le tableau de bord RESS

[English](INSTALL.md) · [Nederlands](INSTALL.nl.md) · [Deutsch](INSTALL.de.md) · **Français** · [Español](INSTALL.es.md)

Valable pour <!--versie-->Pre-release 1.0.0<!--/versie--> · Build <!--build-->81<!--/build-->. Le rôle de chaque écran et de chaque champ est décrit dans le [README](README.fr.md).

| Votre situation | Commencez par |
| --- | --- |
| Pas encore de tableau de bord RESS | [1. Préparation](#1-préparation), puis [2](#2-première-installation) et [3](#3-premiers-paramètres) |
| Vous avez déjà un tableau de bord RESS et voulez le dernier build | [4. Mettre à jour un tableau de bord RESS existant](#4-mettre-à-jour-un-tableau-de-bord-ress-existant) |
| Vous avez déjà vos propres flows ou votre propre tableau de bord dans Node-RED | lisez d'abord [5. À côté de vos propres flows ou tableau de bord](#5-à-côté-de-vos-propres-flows-ou-tableau-de-bord) |
| Vous voulez vous connecter avec des comptes et un code PIN | [6. Module d'accès](#6-module-daccès-connexion-facultatif) |
| Vous voulez aussi utiliser le tableau de bord ou l'application en déplacement | [9. En déplacement via un VPN](#9-en-déplacement-via-un-vpn-facultatif) |

> **Attention : RESS pilote vos onduleurs.** Après le premier deploy, la batterie est en veille (−50 W, ni charge ni décharge par RESS). RESS ne suit le planning
> qu'une fois la première installation terminée dans le tableau de bord. Faites les chapitres 2 et 3 à la suite, en prévoyant environ une heure.

## 1. Préparation

**Ce qu'il vous faut**

- Un système Victron ESS qui fonctionne : Multi(Plus) ou Quattro avec l'assistant ESS, une batterie avec mesure du SoC et un GX compatible avec **Venus OS Large**
  (Cerbo GX, Cerbo-S GX, Ekrano GX, Venus GX, Octo GX, MultiPlus-II GX ou EasySolar-II GX). Le Color Control GX ne l'est pas.
- Internet sur le GX, et un ordinateur sur le même réseau. Un téléphone est peu pratique pour Node-RED.
- Un contrat avec des prix au quart d'heure ou à l'heure. Par défaut, RESS récupère les prix néerlandais chez EnergyZero (sans compte). Si vous habitez ailleurs,
  configurez une autre source de prix, voir [6.5 API](README.fr.md#65-api).

**Sur le GX** (les noms des menus peuvent varier légèrement selon la version de Venus OS)

1. *Settings > General > Firmware > Online updates* : mettez *Image type* sur **Large** et installez la mise à jour. Le GX redémarre.
2. *Settings > Integrations*, partie *Venus OS Large* : activez **Node-RED**. Si vous ne le voyez pas, mettez *Access level* sur *User & Installer*.
3. *Settings > System setup > ESS* : choisissez **Optimized without BatteryLife**. Avec *Keep batteries charged*, RESS ne peut pas piloter correctement.
4. *Settings > Integrations > MQTT Access* (anciennes versions : *Services > MQTT*) : **activez-le**. RESS s'en sert pour reconnaître vos onduleurs, et il est nécessaire pour une borne de recharge, un JK-BMS et l'app.
5. Vérifiez que le fuseau horaire du GX est correct.

**Le paquet Node-RED**

1. Ouvrez `https://<adresse IP du GX>:1881`. Acceptez l'avertissement sur le certificat. Utilisateur `admin`, avec le mot de passe du GX.
2. Menu ☰ > *Manage palette* > *Install* : cherchez **`@flowfuse/node-red-dashboard`** et installez-le (1.39.0 ou plus récent). Cela peut prendre quelques minutes sur un GX.
   L'ancien `node-red-dashboard` est autre chose. Les nœuds Victron sont déjà inclus dans Venus OS Large.

## 2. Première installation

1. Téléchargez le dernier fichier `RESS-Node_Red-Dashboard_…_buildN_….json` du dossier [`flows/`](flows/). Ne modifiez rien dans le fichier.
2. Si vous avez déjà des flows, faites d'abord une sauvegarde : menu ☰ > *Export* > *all flows* > *Download*. Lisez aussi le [chapitre 5](#5-à-côté-de-vos-propres-flows-ou-tableau-de-bord).
3. Menu ☰ > *Import* > *select a file to import*, choisissez le fichier et cliquez sur **Import**. Vous obtenez dix onglets, de *0. Toegang* à *9.0 Accugezondheid* (les noms sont en néerlandais).
4. Si la question *Some of the nodes you are importing already exist* apparaît, choisissez **View nodes…** puis **Import selected**, sans rien changer aux cases à
   cocher. Ne choisissez jamais *Import copy* : tout reçoit alors un autre identifiant, et entre autres le manuel et les droits des invités ne fonctionnent plus.
5. Cliquez sur **Deploy**. La batterie est maintenant en veille jusqu'à ce que vous ayez terminé l'étape 9.
6. Ouvrez le tableau de bord : `https://<adresse IP du GX>:1881/dashboard`. Choisissez votre langue en bas du menu latéral.
7. Le tableau de bord ouvre la fenêtre **Première installation**. Étape 1, *Module d'accès* : cliquez sur **Installer depuis le tableau de bord**, puis désactivez et réactivez Node-RED une fois sur le GX. La fenêtre continue toute seule.
   Si cela ne marche pas, cliquez sur *Le faire soi-même via SSH* et suivez les étapes à l'écran.
8. Étape 2, *Administrateur* : saisissez un nom et choisissez vous-même un code PIN de 4 à 8 chiffres. Il n'y a pas de code par défaut. Vous vous connectez désormais avec ce code.
   Si vous avez une sauvegarde d'un autre Cerbo, cliquez sur *Importer une sauvegarde* sur l'un des trois écrans : tout est alors rempli en une fois. Si vous la choisissez dès l'étape 1, RESS l'ouvre dès que le module fonctionne.
   Saisissez le code PIN avec lequel la sauvegarde a été créée, regardez les différences et cliquez sur *Continuer*.
   Si RESS trouve lui-même des sauvegardes sur le Cerbo, une carte SD ou une clé USB, il demande si vous voulez en restaurer une. Après la connexion, il demande aussi si votre historique peut être récupéré de la carte SD. Si vous ne le voulez pas, cliquez sur *Non, tout configurer à nouveau*.
9. Étape 3, *Onduleurs et raccordement* : RESS recherche vos onduleurs. Vérifiez le type, remplissez les fusibles et la batterie, regardez la proposition et cliquez sur **Enregistrer et démarrer**. Les autres pages s'ouvrent.

Les nœuds Victron affichent *no config* ? Faites glisser un nœud Victron de la palette sur un onglet, supprimez-le et cliquez sur *Deploy*.

## 3. Premiers paramètres

Allez dans **Paramètres**. Chaque colonne a son propre bouton *Enregistrer*. Cliquez sur le titre d'une partie pour l'ouvrir. La limite de raccordement, les puissances et la capacité de la batterie sont déjà remplies par la première installation ; si vous changez plus tard vos onduleurs, cliquez sur **Réglage rapide** dans la colonne 1. Passez ceci en revue :

| Colonne | Ce que vous remplissez | Par défaut |
| --- | --- | --- |
| 1. Puissance Onduleur et SoC | **Limite de raccordement entrant** : la puissance de votre raccordement. 3 × 25 A font environ 17 kW, 1 × 35 A environ 8 kW | 13,75 kW |
| 1. Puissance Onduleur et SoC | **Charge et décharge, jour et nuit** : pas plus que ce que vos onduleurs et votre batterie supportent. La décharge se saisit en nombre négatif | jour 13500 W, nuit 6000 W |
| 1. Puissance Onduleur et SoC | **SoC minimum en décharge** : la batterie est vendue jusqu'à ce niveau | 35% |
| 2. Marges de Cycle et Formules Tarifaires | **Taxe énergie, TVA, suppléments** : selon votre contrat. Après *Enregistrer*, un message propose des formules ; saisissez-les dans les champs de formule et enregistrez encore une fois. Les valeurs par défaut valent pour 2027 : taxe énergie 0,1065 € par kWh TTC et pas de remboursement de la taxe énergie ni de la TVA sur l'électricité injectée. | Pays-Bas, 2027, supplément 0,02 € |
| 2. Marges de Cycle et Formules Tarifaires | **Formules à partir d'une date** (possible plus tard) : si vous savez que vos tarifs vont changer, saisissez à l'avance la date et les nouvelles formules | vide |
| 2. Marges de Cycle et Formules Tarifaires | **Bonus solaire maximal par an** (peut attendre) : jusqu'à combien de kWh injectés par an votre fournisseur paie le bonus solaire | vide, pas de maximum |
| 3. Emplacement et VRM | **Adresse** > *Rechercher la position GPS*, pour les heures de soleil | Groningue (NL) |
| 3. Emplacement et VRM | **ID de site et jeton VRM** (possible plus tard) : pour les statistiques et le programme de vente dans VRM. Le numéro figure dans l'adresse de votre installation dans VRM ; vous créez un jeton dans VRM sous *Preferences > Integrations > Access tokens* | vide |
| 4. Batterie et Sécurité | **Capacité batterie** (au moins 1 kWh) et **SoC maximal en charge** | 32 kWh, 100% |
| 4. Batterie et sécurité | **Charge complète hebdomadaire** (possible plus tard) : activée, avec un jour préféré, si votre batterie doit être régulièrement tout à fait pleine pour équilibrer ses cellules | désactivé |
| 4. Batterie et sécurité | **Poursuivre la voiture après 100%** (possible plus tard) : combien de temps la voiture peut continuer après 100 % pour équilibrer ses cellules | 60 minutes |
| 6. API | **Prévision solaire** (possible plus tard) : clé gratuite de [meteoserver.nl](https://meteoserver.nl) (pour les Pays-Bas), vos panneaux par orientation et *Récupérer la prévision solaire* activé | désactivé |
| 9. Appareils externes | Rien, c'est facultatif. Si vous avez une pompe à chaleur, une ventilation ou un capteur qui communique via MQTT, ou un dongle OBD2 dans votre voiture, associez-le ici, voir [6.8 Appareils externes](README.fr.md#68-appareils-externes) | vide |

Dans *Gestion d'énergie*, désactivez **Bonus Solaire** si votre contrat n'a pas de bonus solaire. Laissez **Dynamic ESS** désactivé si RESS doit piloter.

**Terminé ? Vérifiez ceci :**

1. La colonne 4, partie *Limites GX*, affiche *OK : Optimized sans BatteryLife* sous *Mode ESS sur le GX*.
2. *Gestion d'énergie* affiche votre propre SoC, la puissance réseau et les onduleurs.
3. *RESS* affiche les prix du jour et un planning.
4. Il n'y a pas de notification rouge. *Programme de vente non envoyé à VRM* est normal tant que l'ID de site et le jeton sont vides.
5. RESS suit le planning moins d'une minute après la première installation. Au premier bloc de charge et de décharge, vérifiez que la puissance correspond à ce que vous avez saisi.

Le tableau de bord fonctionne. Les pages des appareils que vous n'avez pas (borne de recharge, JK-BMS) restent vides. Vous pouvez toujours tout arrêter : Node-RED, onglet *0. Toegang*,
**RESS UIT** (arrêt). Victron gère alors la batterie lui-même.

**Borne de recharge, JK-BMS et app**

- **Borne de recharge** (Victron EV Charging Station) et **JK-BMS** (par bus CAN ou dbus-serialbattery) apparaissent d'eux-mêmes quand ils sont reliés au GX et que MQTT est activé.
  La minuterie de recharge fait partie de l'onglet *7.0* ; un flow séparé n'est plus nécessaire.
- **App** : MQTT activé sur le GX suffit ; l'onglet *6.0* s'occupe du reste.

## 4. Mettre à jour un tableau de bord RESS existant

**Ceci est conservé**, car c'est enregistré dans des fichiers sur le GX et non dans les flows : tous les paramètres, le jeton VRM et les clés, les comptes et codes PIN, les statistiques,
les mesures de Santé de la batterie et l'état de *RESS AAN/UIT* (marche/arrêt). Vous n'avez rien à ressaisir.

Choisissez un moment sans bloc de charge ou de décharge et sans session d'apprentissage. Tant que vous ne cliquez pas sur *Deploy*, l'ancien build continue de tourner.

1. Lisez dans le README, sous [Dernières modifications](README.fr.md#dernières-modifications), ce qui est nouveau depuis votre build. Votre numéro de build figure en bas du menu latéral.
2. Faites une sauvegarde : menu ☰ > *Export* > *all flows* > *Download*.
3. Supprimez les anciens onglets RESS : cliquez sur l'onglet *0. Toegang*, maintenez Maj, cliquez sur *9.0 Accugezondheid* et appuyez sur Suppr. Laissez vos propres onglets.
4. Supprimez les anciens nœuds de configuration : menu ☰ > *Configuration nodes*, cliquez sur l'un d'eux, appuyez sur Ctrl+A (Mac : Cmd+A) puis sur Suppr.
   **Si vous avez vos propres flows, ne le faites pas**, mais suivez le [chapitre 5](#5-à-côté-de-vos-propres-flows-ou-tableau-de-bord).
5. Importez le nouveau fichier : menu ☰ > *Import* > *select a file to import* > **Import**. Si la question *already exist* apparaît, cliquez sur *Cancel* et refaites les étapes 3 et 4.
   Avec *Import copy*, tous les onglets existent en double et deux RESS pilotent en même temps.
6. Cliquez sur **Deploy**.
7. Actualisez le tableau de bord dans chaque navigateur ouvert (Ctrl+F5) et vérifiez le nouveau numéro de build en bas du menu latéral. Refaites ensuite les cinq vérifications du chapitre 3.

| Vous venez du | À savoir |
| --- | --- |
| build 80 | Vos paramètres restent en place et le module d'accès reste 1.5.1. Nouveau champ : **Changer l'heure de début à partir de** (*Paramètres* > 2). Il est réglé tout seul sur 0,02 € ; il n'y a rien à remplir. Le planning calcule avec la puissance de charge atteinte dès qu'au moins 3 quarts d'heure de charge ont été mesurés les 7 derniers jours |
| build 79 | Vos paramètres restent en place, il n'y a rien à remplir et le module d'accès reste 1.5.1. Si la batterie se charge ou se décharge à ce moment selon le planning, attendez la fin du bloc. Sous la barre de la page *RESS* se trouve désormais le bouton **Déroulement**. La comparaison commence au premier quart d'heure complet après la mise à jour ; pour ce qui précède, vous ne voyez que la mesure |
| build 78 | **Vous pouvez sauter le build 79** : importez directement ce build |
| build 78 | Vos paramètres restent en place et il n'y a rien à remplir. Si la batterie se charge à ce moment selon le planning, attendez la fin du bloc. Il y a un nouveau module d'accès, 1.5.1, uniquement pour le nouveau nom des sauvegardes : dans la fenêtre *Nouveau module d'accès*, cliquez sur **Installer depuis le tableau de bord**, puis désactivez et réactivez Node-RED une fois sur le GX. *Plus tard* est aussi possible. Les sauvegardes avec l'ancien nom restent dans la liste et restent utilisables |
| build 77 | **Vous pouvez sauter le build 78** : importez directement ce build |
| build 77 | Vos paramètres restent en place. Il y a un nouveau module d'accès, 1.5.1. Le tableau de bord ouvre de lui-même *Paramètres* avec la fenêtre *Nouveau module d'accès* : cliquez sur **Installer depuis le tableau de bord**, puis désactivez et réactivez Node-RED une fois sur le GX. Vous pouvez aussi choisir *Plus tard* : seuls le niveau de batterie de la voiture et les nouvelles règles de conservation de la carte SD ne fonctionnent alors pas encore |
| build 77 | *Paramètres* a changé d'aspect : chaque partie s'ouvre d'un clic sur son titre. *Limites GX* et *Mode ESS sur le GX* sont maintenant dans la colonne 4. *Remonter jusqu'à* s'appelle *Conserver sur le Cerbo*, et la conservation du journal s'appelle *Conserver sur la carte SD* et vaut maintenant pour tout ce qui est sur la carte |
| build 77 | Si vous recevez un bonus solaire jusqu'à un maximum par an, saisissez-le dans *Paramètres* > 2 > *Bonus solaire maximal par an*. Vérifiez aussi si vos formules de vente pour 2027 contiennent encore la TVA ou la taxe énergie ; RESS ne modifie pas vos formules lui-même |
| build 76 | Vérifiez d'abord dans *Paramètres* > 4 que **Capacité batterie** est renseignée (au moins 1 kWh). Si elle vaut 0, RESS ne fait pas de planning et la batterie reste en veille jusqu'à ce que vous indiquiez la taille de votre batterie ; un message vous le signale. Trois champs de la colonne 2 ont disparu car ils n'avaient plus d'effet. Il n'y a rien d'autre à faire : vos paramètres restent en place. Il y a toutefois un nouveau module d'accès, voir la ligne ci-dessus |
| build 75 | Il y a un nouveau module d'accès, 1.5.1, pour *Code PIN oublié ?*. Le tableau de bord ouvre de lui-même *Paramètres* avec la fenêtre *Nouveau module d'accès* : cliquez sur **Installer via le tableau de bord**, puis désactivez et réactivez Node-RED une fois sur le GX. Tout le monde se reconnecte ensuite ; RESS demande une date de naissance et une question de sécurité. Vous pouvez aussi choisir *Plus tard*. Avec l'ancien module, tout continue de fonctionner comme avant. La recharge intelligente charge désormais sans interruption, à 6 A pendant les quarts d'heure les plus chers, et la borne revient sur *Arrêt* après la charge. Vos paramètres sont conservés |
| build 74 | Vos paramètres restent en place. Nouveaux : *Poursuivre la charge dès SoC* (100 %), *Poursuivre la voiture après 100%* (60 minutes) et deux interrupteurs d'ajustement automatique (activés). Le module d'accès passe à 1.5.1, voir la ligne ci-dessous |
| build 73 | **Vous pouvez sauter le build 74.** À l'importation et après un redémarrage, RESS ne modifie plus jamais une valeur que vous avez saisie. Faites une sauvegarde avant de supprimer les onglets (*Paramètres > 7. Données* > **Sauvegarde**) et vérifiez ensuite une fois que toutes les valeurs dans *Paramètres* sont justes, surtout la limite de raccordement, les puissances, la capacité de la batterie et les formules. Le build 73 pouvait remplir des valeurs par défaut lors d'un démarrage lent ; si elles sont encore là, ressaisissez vos propres valeurs |
| build 73 | Des formules pour 2027 sont déjà utilisées alors que nous sommes encore en 2026 ? Mettez vos formules de 2026 dans les champs habituels (*Paramètres* > colonne 2) et celles de 2027 sous *Formules à partir d'une date*, avec le 1er janvier 2027. Recalculez ensuite avec *Corriger les montants dans Statistiques* les jours calculés avec de mauvaises formules |
| build 73 | Il n'y a rien à remplir. Importez à un moment où la batterie et la voiture ne chargent pas. Après le premier démarrage, RESS récupère tout de suite les prix d'aujourd'hui et de demain, même tard le soir. Ensuite, ils sont conservés quand Node-RED redémarre |
| build 73 | Il y a un nouveau module d'accès, 1.5.1. Avec l'ancien (1.2.8), les sauvegardes, l'importation et la copie sur la carte SD continuent de fonctionner ; seuls le journal et les graphiques de charge de la voiture ne vont alors pas sur la carte. Le tableau de bord ouvre de lui-même *Paramètres* avec la fenêtre *Nouveau module d'accès* : cliquez sur **Installer depuis le tableau de bord**, puis désactivez et réactivez Node-RED une fois sur le GX |
| build 73 | *Charge complète hebdomadaire* est désactivée. Si vous voulez que la batterie s'équilibre chaque semaine, activez-la dans *Paramètres* > colonne 4 et choisissez un jour préféré |
| build 72 | **Si vous avez l'onglet *Victron custom laadplanner*, supprimez-le après l'importation.** RESS exécute maintenant lui-même la minuterie de recharge ; une minuterie en cours continue. Tant que l'ancien onglet est là, RESS ne touche pas à la minuterie et la page *Borne de recharge* le signale |
| build 72 | Il y a un nouveau module d'accès, 1.5.1. Le tableau de bord ouvre de lui-même *Paramètres* avec la fenêtre *Nouveau module d'accès* : cliquez sur **Installer depuis le tableau de bord**, puis désactivez et réactivez Node-RED une fois sur le GX. Sans cela, vous ne pouvez ni créer, ni restaurer, ni importer de sauvegarde ; tout le reste continue de fonctionner. Si vous n'utilisez pas le module d'accès, il n'y a rien à faire |
| build 72 | *Statistiques* affiche maintenant des montants. Pour les jours précédents, RESS récupère lui-même les prix et calcule avec vos formules actuelles ; cela commence quelques minutes après le démarrage. Si cela échoue pour un jour, vous ne voyez que les kWh |
| build 72 | **Autour du 1er janvier 2027 :** vos propres formules ne changent pas d'elles-mêmes. Si le remboursement de la taxe énergie sur l'injection prend fin pour vous, retirez-la des deux formules de vente (*Paramètres* > colonne 2) et vérifiez le montant de la taxe énergie |
| build 71 | Voir les lignes ci-dessus |
| build 70 | Mettez aussi le module d'accès à jour, voir les lignes ci-dessus. Il n'y a rien d'autre à régler. Un planning de charge qui n'a pas encore été lancé avec *Démarrer minuterie* est abandonné ; une minuterie ou une session de charge en cours continue normalement. Actualisez chaque navigateur ouvert avec Ctrl+F5 |
| build 69 ou plus ancien | Mettez le module d'accès à jour vers la version 1.5.1 : *Paramètres > 5. Accès* > *Mettre le module à jour vers 1.5.1*, puis désactivez et réactivez Node-RED une fois sur le GX. Sans cela, vous ne pouvez ni créer ni importer de sauvegarde. La fenêtre *Première installation* n'apparaît pas : vos paramètres restent valables. *Ajuster automatiquement* pour le rendement du système est désactivé |
| build 68 ou plus ancien | Il y a maintenant un interrupteur principal *RESS AAN/UIT* (marche/arrêt) sur l'onglet *0. Toegang*. Il est activé après la mise à jour |
| build 62 ou plus ancien | Si vous utilisez le module d'accès, mettez-le aussi à jour vers la version 1.5.1, voir le [chapitre 6](#6-module-daccès-connexion-facultatif) |
| build 60 ou plus ancien | Le planning continue maintenant d'un jour à l'autre. *Écart de bloc minimal* et le nombre maximal de quarts d'heure par cycle n'existent plus |

Les nouveaux champs reçoivent d'eux-mêmes une valeur par défaut. Après la mise à jour, vérifiez dans *Paramètres* si elle vous convient.

**Revenir au build précédent :** faites les étapes 3 à 7 avec le fichier `RESS-Node_Red-Dashboard` précédent. Il se trouve dans l'historique du dossier `flows/`, ou utilisez
votre sauvegarde si vous n'avez pas de flows à vous. Le build 68 ou plus ancien active toujours RESS. Jusqu'au build 77 inclus, le fichier des flows s'appelle `alle-flows_buildN_….json`.

**Après une mise à jour de Venus OS**, les flows, paquets et paramètres restent en place. Seul le mot de passe root est réinitialisé ; il ne sert que pour SSH.

## 5. À côté de vos propres flows ou tableau de bord

RESS peut fonctionner à côté de vos propres flows. Faites toujours d'abord une sauvegarde.

- **Vos propres flows qui pilotent les mêmes choses doivent être désactivés :** la consigne réseau, le SoC minimum, les limites de charge et d'onduleur, Dynamic ESS et la borne. Sinon ils se contrarient.
- **Votre propre Dashboard 2.0** (`@flowfuse/node-red-dashboard`) : les pages de RESS arrivent dans le même menu latéral que vos pages. L'adresse et le nom de votre tableau de bord restent.
- **Ancien tableau de bord** (`node-red-dashboard`, adresse `/ui`) : il continue simplement de fonctionner à côté.

**La première fois :** suivez le chapitre 2. Comme vous avez déjà des nœuds Victron, la question *already exist* apparaît. Choisissez **View nodes…** et **Import selected** et laissez les cases telles quelles.

**Mise à jour :** à l'étape 4 du chapitre 4, supprimez seulement les nœuds de configuration de RESS. Cliquez dessus en maintenant Ctrl et appuyez sur Suppr :

- les pages Energiebeheer, Statistieken, RESS, Laadpaal, JK-BMS, Accugezondheid et Instellingen, et les groupes qui en dépendent ;
- le thème *Victron ESS Thema* et le broker MQTT *Cerbo (localhost) app-koppeling* ;
- le tableau de bord *Victron ESS Dashboard*, seulement si aucune de vos pages n'en dépend.

Laissez *Victron Energy Client* et tout ce qui est à vous. Choisissez ensuite **View nodes…** et **Import selected** lors de l'importation.

## 6. Module d'accès (connexion, facultatif)

Sans ce module, le tableau de bord fonctionne sans connexion pour tous ceux qui sont sur votre réseau. Avec le module, vous vous connectez comme Administrateur (tout), Utilisateur (commander, sans Paramètres) ou
Invité (consultation seule). Le GX le contrôle lui-même, pas seulement le navigateur. La dernière version est **1.5.1**, pour chaque build à partir du 63.

**Depuis le tableau de bord** (à partir du build 70, sans mot de passe root) : *Paramètres > 5. Accès* > **Installer le module** ou **Mettre le module à jour vers 1.5.1** > *Installer depuis le tableau de bord*. RESS sauvegarde d'abord
les fichiers existants. Désactivez puis réactivez ensuite Node-RED une fois sur le GX. Pour une nouvelle installation, c'est l'étape 1 de la fenêtre. Le reste de ce chapitre ne sert que si cela échoue ou si vous voulez le faire vous-même. Le bouton installe deux fichiers : le module et le fichier pour les codes QR. Si seul ce dernier manque plus tard, le bouton **Installer le fichier QR** apparaît.

**Le faire soi-même : d'abord l'accès par SSH.** Suivez [Victron: root access](https://www.victronenergy.com/live/ccgx:root_access) pour créer un mot de passe root et activer *SSH on LAN*.

**Installer**

1. Copiez les deux fichiers du dossier [`cerbo/`](cerbo/) sur le GX :

   ```sh
   scp cerbo/ress-toegang.js cerbo/ress-toegang-qrcode.js root@<adresse IP>:/data/home/nodered/.node-red/
   ```

2. Sur le GX, ouvrez (ou créez) `/data/home/nodered/.node-red/settings-user.js` et ajoutez-y le module. S'il contient déjà quelque chose, laissez-le et ajoutez seulement la ligne avec `require`.
   S'il contient déjà `dashboard` ou `functionGlobalContext`, il faut les fusionner.

   ```js
   module.exports = {
       ...require('./ress-toegang.js'),
   };
   ```

3. Redémarrez Node-RED : `svc -t /service/node-red-venus`, ou désactivez puis réactivez Node-RED sur le GX.
4. Si *Paramètres > 5. Accès* n'affiche plus *Le module d'accès n'est pas installé*, cela fonctionne. Tant que l'accès est désactivé, rien d'autre ne change.

**Mettre en service** (après la fenêtre *Première installation*, les étapes 1, 3 et 4 sont déjà faites)

1. *Paramètres > 5. Accès > Comptes* : créez au moins un administrateur, avec un code PIN de 4 à 8 chiffres.
2. Facultatif : *Modifier Authenticator* > *Nouveau*, scannez le code QR avec Google ou Microsoft Authenticator et confirmez avec *Associer*. Activez ensuite *Activer Authenticator*.
3. Node-RED, onglet *0. Toegang* : cliquez sur **Toegang AAN** (accès activé). Ce n'est possible qu'avec un administrateur actif.
4. Activez **Demander le code PIN** dans *5. Accès*.

**Mise à jour :** avec le bouton dans *5. Accès*, ou copiez à nouveau `ress-toegang.js` et redémarrez Node-RED. Les comptes et les codes restent ; ceux qui étaient connectés doivent se reconnecter.

**Code PIN oublié** (à partir du module d'accès 1.4.0). Essayez dans cet ordre :

1. *Code PIN oublié ?* sur l'écran de connexion, avec votre date de naissance et votre question de sécurité. Un administrateur ne peut le faire que si l'Authenticator est activé.
2. *Je ne m'en souviens plus* : un administrateur crée alors un code PIN provisoire pour vous.
3. Via Node-RED, par exemple si le seul administrateur a perdu le code PIN. Dans l'onglet *0. Toegang*, cliquez sur **Toegang UIT** (accès désactivé). Ouvrez le tableau de bord, allez dans *Paramètres > 5. Accès > Comptes*, cliquez sur ✎ à côté de votre compte, saisissez deux fois un nouveau code PIN et cliquez sur *Enregistrer*.
   Cliquez ensuite tout de suite sur **Toegang AAN** (accès activé) dans Node-RED : tant que l'accès est désactivé, toute personne de votre réseau peut commander le tableau de bord.

**Accès de secours :** Node-RED, onglet *0. Toegang*, **Toegang UIT** (accès désactivé). Si cela ne marche pas, retirez la ligne avec `require` de `settings-user.js` et redémarrez Node-RED.
Tout effacer : supprimez `ress-toegang.json` et redémarrez. La suite sur la connexion se trouve sous [7. Accès](README.fr.md#7-accès).

**Voir la démo sur l'écran d'accueil** (facultatif) : copiez aussi `demo/ress-dashboard-demo_Pre-release-1.0.0_build81_2027-01-01_1649.html` dans le même dossier du GX et nommez-le `ress-dashboard-demo.html`, donc sans numéro de build. Sans ce fichier, le lien n'apparaît pas. La démo ne montre que des données inventées et n'a pas accès à votre tableau de bord.

## 7. Résoudre les problèmes

| Ce que vous voyez | Ce que vous faites |
| --- | --- |
| *Unknown nodes* ou *missing node types* à l'importation | Installez `@flowfuse/node-red-dashboard` ([chapitre 1](#1-préparation)) et cliquez à nouveau sur *Deploy* |
| Les nœuds Victron affichent *no config* ou ne sont pas connectés | Faites glisser un nœud Victron sur un onglet, supprimez-le et cliquez sur *Deploy* |
| La fenêtre *Première installation* reste au module d'accès | Désactivez puis réactivez Node-RED une fois sur le GX. Si cela n'aide pas, suivez *Le faire soi-même via SSH* ([chapitre 6](#6-module-daccès-connexion-facultatif)) |
| *Cannot GET /dashboard* | Vérifiez le paquet et cliquez sur *Deploy*. Si vous avez votre propre tableau de bord, utilisez son adresse |
| Des onglets ou des pages apparaissent en double | *Import copy* a été utilisé. Supprimez tous les onglets et nœuds de configuration RESS et importez à nouveau ([chapitre 4](#4-mettre-à-jour-un-tableau-de-bord-ress-existant)) |
| Pas de prix | Vérifiez Internet sur le GX et utilisez *Tester* sous *Paramètres > 6. API* |
| La borne, le JK-BMS ou l'app reste vide | Activez MQTT sur le GX et vérifiez que l'appareil figure dans le menu du GX |
| Les onduleurs ne suivent pas RESS | Vérifiez *Mode ESS sur le GX* (colonne 4), que Dynamic ESS est désactivé et qu'aucun autre flow ne pilote |
| *RESS est désactivé* sur chaque page | Node-RED, onglet *0. Toegang* : cliquez sur **RESS AAN** (marche) |
| Anciens écrans après la mise à jour | Actualisez avec Ctrl+F5, ou fermez le tableau de bord et rouvrez-le |

## 8. Données, sauvegarde et suppression

Tout se trouve sur le GX dans `/data/home/nodered/.node-red/` : `ess_dashboard_instellingen.json` (paramètres, jeton et clés), `ress_hoofdschakelaar.json`, `ress-toegang.json` (comptes),
`ess_accu_gezondheid_a.json` et `_b.json`, et les dossiers `ress-statistieken/` et `ress-backups/`. Pour une sauvegarde complète, copiez ces fichiers par SSH. Ne les partagez pas : ils contiennent des clés.
`ress_geheugen.json` en fait aussi partie : il contient les prix, le planning et les dernières notifications et avertissements pour après un redémarrage. Il n'est pas nécessaire de le copier ; s'il manque, RESS récupère tout à nouveau.
À partir du build 75, `ress-statistieken/` contient aussi les graphiques de charge de la voiture (`laden_AAAA-MM.jsonl`, quelques Mo par mois au maximum). Avec le module d'accès 1.3.0, ils sont aussi copiés sur la carte SD la nuit.

**La durée de conservation** (à partir du build 78, avec le module d'accès 1.5.0) se choisit dans *Paramètres > 7. Données*. Par défaut 1 an sur le Cerbo et 5 ans sur la carte SD. Ensuite, le mois le plus ancien est effacé ; du Cerbo seulement une fois que ce mois est sur la carte, et de la carte plus tôt seulement si elle est pleine à 90%. RESS n'efface jamais les sauvegardes.
La carte contient aussi ce que la voiture signale via un dongle OBD2, dans `ress-backups/auto/`, sans numéro de châssis. La clé du lecteur et le numéro de châssis se trouvent uniquement dans `ress-toegang.json` et ne font pas partie d'une sauvegarde : sur un autre Cerbo, créez une nouvelle clé et associez à nouveau le dongle.

**Sauvegarde des paramètres** (à partir du build 73) : *Paramètres > 7. Données* > **Sauvegarde**. Vous la gardez sur le Cerbo lui-même (5 au maximum), sur une clé USB ou une carte SD, ou vous la téléchargez. Elle est chiffrée avec le code PIN de l'Administrateur.
Vous la restaurez depuis la même liste, ou sur un autre Cerbo avec **Importer**. Les fichiers exportés avec le build 70, 71 ou 72 restent utilisables.

**Les fichiers terminés par `.tmp`, `.kapot` ou `.onleesbaar`** sont créés par RESS lui-même. `.tmp` est un fichier en cours d'écriture. Si un fichier était illisible, par exemple après une coupure de courant, RESS le garde sous `.kapot` (statistiques)
ou `.onleesbaar` (paramètres) au lieu d'écrire par-dessus.

### Carte SD pour les sauvegardes et une copie de votre historique (facultatif)

S'il y a une carte SD dans le GX, RESS y enregistre chaque nuit une copie de vos statistiques et vous pouvez y garder des sauvegardes. Le GX reste la source : tout fonctionne aussi sans carte. Une carte microSD ou microSDHC jusqu'à 32 Go convient.
Le GX écrit alors aussi ses propres journaux VRM sur la carte, environ 25 Mo par mois ([Victron](https://www.victronenergy.com/media/pg/Cerbo_GX/en/vrm-portal.html)).
À partir du build 74, RESS tient aussi un journal sur la carte, dans `ress-backups/logboek/` : environ 150 Mo par an. Cela nécessite le module d'accès 1.2.9. Vous l'ouvrez avec *Paramètres > 7. Données* > **Journal**.

Sur une carte FAT ou exFAT, telle qu'on l'achète, seul le GX lui-même peut écrire, pas RESS. Préparez-la donc une seule fois en ext4, avec un dossier propre à RESS.

> **Cela efface tout sur la carte.** Un PC Windows ne peut ensuite pas lire directement une carte ext4 ; vous téléchargez vos sauvegardes depuis le tableau de bord.

1. Connectez-vous au GX en root par SSH, voir le [chapitre 6](#6-module-daccès-connexion-facultatif).
2. Insérez la carte dans le GX et cherchez son nom : `mount | grep /run/media`. Vous voyez par exemple `/dev/mmcblk0p1 on /run/media/mmcblk0p1 type vfat`. Utilisez ci-dessous exactement ce nom : un autre nom peut être la mémoire interne du GX.
3. Laissez la carte en place et choisissez sur le GX *Settings > VRM* > **Eject** pour le stockage. Vérifiez avec `mount | grep mmcblk0p1` que plus rien n'apparaît. Sans cette étape, vous obtenez *target is busy* ou *is mounted*.
4. Formatez la carte : `mkfs.ext4 /dev/mmcblk0p1`, et confirmez avec `y`.
5. Retirez la carte et remettez-la. `mount | grep mmcblk0p1` affiche maintenant `type ext4`.
6. Créez le dossier et donnez-le à Node-RED :

   ```sh
   mkdir -p /run/media/mmcblk0p1/ress-backups
   chown nodered /run/media/mmcblk0p1/ress-backups
   ls -ld /run/media/mmcblk0p1/ress-backups
   ```

   La dernière ligne indique `nodered` comme propriétaire.
7. En quelques minutes, *Paramètres > 7. Données* > *Carte SD* affiche *utilisée*. Si vous aviez retiré la carte à cet endroit, cliquez sur **Réutiliser la carte SD**.

Les droits se trouvent sur la carte elle-même et restent donc après un redémarrage, une mise à jour de Venus OS ou une réinsertion. Une autre carte doit être préparée à nouveau. RESS écrit seulement dans `ress-backups` et ne touche à rien d'autre sur la carte.
Il en va de même pour une clé USB ; elle s'appelle alors par exemple `sda1`. Retirer la carte : *Paramètres > 7. Données* > **Retirer la carte SD** et attendez *Vous pouvez retirer la carte*.

**Supprimer**

1. Node-RED, onglet *0. Toegang* : cliquez sur **RESS UIT** (arrêt) et attendez que *losgelaten* (libéré) s'affiche. Le GX a alors retrouvé ses valeurs normales.
2. Supprimez les onglets et nœuds de configuration comme aux étapes 3 et 4 du [chapitre 4](#4-mettre-à-jour-un-tableau-de-bord-ress-existant) et cliquez sur **Deploy**.
3. Si vous utilisez le module d'accès, retirez la ligne avec `require` de `settings-user.js` et redémarrez Node-RED.
4. Ne supprimez les fichiers ci-dessus que si vous n'avez plus besoin des données.

## 9. En déplacement via un VPN (facultatif)

Chez vous, vous ouvrez le tableau de bord directement. En déplacement, un VPN permet de le faire en toute sécurité : une connexion protégée entre votre téléphone ou ordinateur et le GX. Avec **Tailscale** sur le GX lui-même, aucun appareil supplémentaire n'est nécessaire.

> **Ceci ne fait pas partie de Venus OS et ne vient pas de Victron.** Victron travaillait à sa propre version, mais ce projet a été [abandonné](https://community.victronenergy.com/t/tailscale-update/32304). SetupHelper et TailscaleGX sont l'œuvre d'un utilisateur. Vous les installez sous votre propre responsabilité. TailscaleGX fonctionne sous Venus OS v3.86 (constaté en décembre 2026). RESS fonctionne aussi sans eux.

1. Créez un compte Tailscale et installez l'application Tailscale sur votre téléphone ou ordinateur. Connectez-vous-y.
2. Installez [SetupHelper](https://github.com/kwindrem/SetupHelper) sur le GX. Téléchargez depuis cette page le fichier `venus-data-SetupHelperInstall.tgz` et ne le décompressez pas. Placez-le à la racine d'une clé USB fraîchement formatée, branchez-la sur le GX et redémarrez le GX. Retirez la clé dès que l'écran du GX réapparaît. N'utilisez pas la carte SD de RESS, car il faudrait alors l'effacer. L'installation via SSH est aussi possible, les commandes sont sur la même page.
3. Revenez à l'ancien affichage du GX (*Classic UI*), car les menus de SetupHelper et de TailscaleGX se trouvent uniquement là. Connectez-vous au GX via SSH et saisissez cette commande : `dbus -y com.victronenergy.settings /Settings/Gui/RunningVersion SetValue 1`. Ouvrez ensuite `http://<adresse IP du GX>/gui-v1/` dans un nouvel onglet de votre navigateur. Avec `SetValue 2`, vous réactivez plus tard le nouvel affichage.
4. Sur le GX, ouvrez *Settings > Package manager*, tout en bas dans l'affichage classique (*Classic UI*). Choisissez *Inactive packages*, puis `TailscaleGX`. Si [TailscaleGX](https://github.com/kwindrem/TailscaleGX) n'y figure pas, choisissez *new* et saisissez : nom `TailscaleGX`, utilisateur `kwindrem`, version `latest`. Choisissez ensuite *Proceed*.
5. Sur le GX, allez dans *Settings > General > Remote access via tailscale* et activez *Allow remote connections*. Ce menu n'existe que dans l'affichage classique (*Classic UI*). Pour le nouvel affichage, il existe une page séparée, [VenusOS-TailscaleUI](https://github.com/florent1080/VenusOS-TailscaleUI), qui ne fonctionne qu'avec certaines versions de Venus OS.
6. Ouvrez le lien affiché à l'écran et reliez le GX au **même** compte Tailscale. Le GX affiche ensuite son adresse Tailscale.
7. Dans Tailscale, activez [*Disable key expiry*](https://tailscale.com/kb/1028/key-expiry) pour le GX. Sinon, vous devrez reconnecter le GX après un certain temps, par défaut après 180 jours.
8. Activez Tailscale sur votre téléphone ou ordinateur et ouvrez `https://<adresse Tailscale du GX>:1881/dashboard`.

- **Application** : saisissez la même adresse sous *Instellingen > Verbinding > VPN* (paramètres, connexion). L'application utilise MQTT, port 1883, ou 8883 avec TLS. MQTT doit être activé sur le GX.
- **N'ouvrez aucun port sur votre routeur.** Ce n'est pas nécessaire, et le GX serait alors accessible à tous sur Internet.
- **Votre code PIN reste valable.** Un VPN ne remplace pas le [module d'accès](#6-module-daccès-connexion-facultatif). Activez *Demander le code PIN*, car tout appareil avec votre compte Tailscale peut atteindre le GX.
- **Après une mise à jour de Venus OS**, SetupHelper réinstalle ses paquets automatiquement. Vérifiez tout de même ensuite que la connexion fonctionne.
- **IP forwarding** dans TailscaleGX peut rester désactivé. Il ne sert qu'à atteindre d'autres appareils chez vous via le GX, et il consomme de la puissance de calcul.
