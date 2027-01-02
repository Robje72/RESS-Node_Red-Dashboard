# Installing and updating the RESS dashboard

**English** · [Nederlands](INSTALL.nl.md) · [Deutsch](INSTALL.de.md) · [Français](INSTALL.fr.md) · [Español](INSTALL.es.md)

Valid for <!--versie-->Pre-release 1.0.0<!--/versie--> · Build <!--build-->81<!--/build-->. What every screen and field does is described in the [README](README.md).

| Your situation | Start at |
| --- | --- |
| No RESS dashboard yet | [1. Preparation](#1-preparation), then [2](#2-first-installation) and [3](#3-first-settings) |
| You already have a RESS dashboard and want the latest build | [4. Updating an existing RESS dashboard](#4-updating-an-existing-ress-dashboard) |
| You already have flows or a dashboard of your own in Node-RED | first read [5. Next to your own flows or dashboard](#5-next-to-your-own-flows-or-dashboard) |
| You want to log in with accounts and a PIN | [6. Access module](#6-access-module-login-optional) |
| You also want to use the dashboard or the app when you are away | [9. Away from home via a VPN](#9-away-from-home-via-a-vpn-optional) |

> **Please note: RESS controls your inverters.** After the first deploy the battery is on standby (−50 W, no charging or discharging by RESS). RESS only starts following the schedule
> once the first-time setup in the dashboard is finished. Do chapters 2 and 3 in one go, and set aside about an hour.

## 1. Preparation

**What you need**

- A working Victron ESS system: Multi(Plus) or Quattro with the ESS assistant, a battery with SoC measurement and a GX that can run **Venus OS Large**
  (Cerbo GX, Cerbo-S GX, Ekrano GX, Venus GX, Octo GX, MultiPlus-II GX or EasySolar-II GX). The Color Control GX cannot.
- Internet on the GX, and a computer in the same network. A phone is awkward for Node-RED.
- A contract with quarter-hourly or hourly prices. By default RESS fetches the Dutch prices from EnergyZero (no account needed). If you live elsewhere,
  set up another price source, see [6.5 APIs](README.md#65-apis).

**On the GX** (menu names may differ slightly between Venus OS versions)

1. *Settings > General > Firmware > Online updates*: set *Image type* to **Large** and install the update. The GX restarts.
2. *Settings > Integrations*, section *Venus OS Large*: switch **Node-RED** on. If you do not see it, set *Access level* to *User & Installer*.
3. *Settings > System setup > ESS*: choose **Optimized without BatteryLife**. With *Keep batteries charged* RESS cannot control the system properly.
4. *Settings > Integrations > MQTT Access* (older versions: *Services > MQTT*): switch this **on**. RESS uses it to recognise your inverters, and you need it for an EV charger, JK-BMS and the app.
5. Check that the time zone of the GX is correct.

**The Node-RED package**

1. Open `https://<IP address of the GX>:1881`. Accept the certificate warning. User name `admin`, with the password of the GX.
2. Menu ☰ > *Manage palette* > *Install*: search for **`@flowfuse/node-red-dashboard`** and install it (1.39.0 or newer). This can take several minutes on a GX.
   The old `node-red-dashboard` is something else. The Victron nodes are already part of Venus OS Large.

## 2. First installation

1. Download the latest `RESS-Node_Red-Dashboard_…_buildN_….json` from the [`flows/`](flows/) folder. Do not change anything in the file.
2. If you already have flows, make a backup first: menu ☰ > *Export* > *all flows* > *Download*. Also read [chapter 5](#5-next-to-your-own-flows-or-dashboard).
3. Menu ☰ > *Import* > *select a file to import*, choose the file and click **Import**. You get ten tabs, from *0. Toegang* to *9.0 Accugezondheid* (the tab names are Dutch).
4. If you see *Some of the nodes you are importing already exist*, choose **View nodes…** and then **Import selected**, without changing any of the
   tick boxes. Never choose *Import copy*: everything then gets a different ID, and the manual and the guest rights, among other things, stop working.
5. Click **Deploy**. The battery is now on standby until you have finished step 9.
6. Open the dashboard: `https://<IP address of the GX>:1881/dashboard`. Choose your language at the bottom of the side menu.
7. The dashboard opens the pop-up **First-time setup**. Step 1, *Access module*: click **Install from the dashboard** and then switch Node-RED off and on again once on the GX. The pop-up continues by itself.
   If it does not work, click *Do it yourself via SSH* and follow the steps on the screen.
8. Step 2, *Administrator*: enter a name and choose your own PIN of 4 to 8 digits. There is no default PIN. From now on you log in with it.
   If you have a backup from another Cerbo, click *Import a backup* on any of the three screens: everything is then filled in at once. If you choose it at step 1 already, RESS opens it as soon as the module is running.
   Enter the PIN the backup was made with, look at the differences and click *Continue*.
   If RESS itself finds backups on the Cerbo, an SD card or a USB stick, it asks whether you want to restore one. After logging in it also asks whether your history may be restored from the SD card. If you don't want that, click *No, set up from scratch*.
9. Step 3, *Inverters and connection*: RESS looks for your inverters. Check the type, fill in the fuses and the battery, look at the proposal and click **Save and start**. The other pages open.

Do the Victron nodes show *no config*? Drag one Victron node from the palette onto a tab, delete it again and click *Deploy*.

## 3. First settings

Go to **Settings**. Every column has its own *Save* button. Click the heading of a section to open it. The grid limit, power values and battery capacity were already filled in by the first-time setup; if you change your inverters later, click **Quick setup** in column 1. Go through these:

| Column | What to fill in | Default |
| --- | --- | --- |
| 1. Inverter Power and SoC | **Grid connection limit in**: the power of your grid connection. 3 × 25 A is about 17 kW, 1 × 35 A about 8 kW | 13.75 kW |
| 1. Inverter Power and SoC | **Charge and Discharge, day and night**: no higher than your inverters and battery can handle. Enter discharge as a negative number | day 13500 W, night 6000 W |
| 1. Inverter Power and SoC | **Discharge minimum SoC**: the battery is sold down to this level | 35% |
| 2. Cycle Margins and Tariff Formulas | **Energy tax, VAT, surcharges**: from your own contract. After *Save* you get a message with suggested formulas; type them into the formula fields and save once more. The default is based on 2027: energy tax € 0.1065 per kWh including VAT and no energy tax or VAT returned on what you feed in. | the Netherlands, 2027, surcharge € 0.02 |
| 2. Cycle Margins and Tariff Formulas | **Maximum solar bonus per year** (can wait): up to how many kWh of feed-in per year your supplier pays the solar bonus | empty, no maximum |
| 2. Cycle margins and tariff formulas | **Formulas from a date** (can be done later): if you know your rates will change, enter the date and the new formulas in advance | empty |
| 3. Location and VRM | **Address** > *Find GPS location*, for the sun times | Groningen (NL) |
| 3. Location and VRM | **VRM site ID and token** (can be done later): for statistics and the selling schedule in VRM. The number is in the address of your installation in VRM; you create a token in VRM under *Preferences > Integrations > Access tokens* | empty |
| 4. Battery and Safety | **Battery capacity** (at least 1 kWh) and **Maximum SoC when charging** | 32 kWh, 100% |
| 4. Battery and safety | **Weekly full charge** (can be done later): on, with a preferred day, if your battery needs to be completely full regularly to balance its cells | off |
| 4. Battery and safety | **Keep charging car after 100%** (can be done later): how long the car may keep charging after 100% to balance its cells | 60 minutes |
| 6. APIs | **Solar forecast** (can be done later): free key from [meteoserver.nl](https://meteoserver.nl) (for the Netherlands), your panels per orientation and *Fetch solar forecast* on | off |
| 9. External devices | Nothing, this is optional. If you have a heat pump, ventilation or sensor that reports via MQTT, or an OBD2 dongle in your car, you link it here, see [6.8 External devices](README.md#68-external-devices) | empty |

On *Energy management*, switch **Solar Bonus** off if your contract has no solar bonus. Leave **Dynamic ESS** off if RESS should be in control.

**Done? Check this:**

1. Column 4, section *GX limits*, shows *OK: Optimized without BatteryLife* under *ESS mode on the GX*.
2. *Energy management* shows your own SoC, the grid power and the inverters.
3. *RESS* shows today's prices and a schedule.
4. There are no red notifications. *Selling schedule not sent to VRM* is normal as long as site ID and token are empty.
5. Within a minute after the first-time setup RESS follows the schedule. During the first charge and discharge block, check that the power matches what you filled in.

The dashboard now works. Pages of devices you do not have (EV charger, JK-BMS) stay empty. You can always stop everything: Node-RED, tab *0. Toegang*,
**RESS UIT** (off). Victron then controls the battery itself.

**EV charger, JK-BMS and app**

- **EV charger** (Victron EV Charging Station) and **JK-BMS** (via CAN bus or dbus-serialbattery) appear by themselves once they are connected to the GX and MQTT is on.
  The charge timer is part of tab *7.0*; a separate flow is no longer needed.
- **App**: MQTT on the GX is enough; tab *6.0* takes care of the rest.

## 4. Updating an existing RESS dashboard

**This is kept**, because it is stored in files on the GX and not in the flows: all settings, the VRM token and the keys, accounts and PINs, statistics,
Battery health measurements and the state of *RESS AAN/UIT* (on/off). You do not have to fill in anything again.

Choose a moment without a charge or discharge block and without a learning session. Until you click *Deploy*, the old build simply keeps running.

1. Read under [Latest changes](README.md#latest-changes) in the README what is new since your build. Your build number is at the bottom of the side menu.
2. Make a backup: menu ☰ > *Export* > *all flows* > *Download*.
3. Delete the old RESS tabs: click tab *0. Toegang*, hold Shift, click *9.0 Accugezondheid* and press Delete. Leave your own tabs in place.
4. Delete the old config nodes: menu ☰ > *Configuration nodes*, click one of them, press Ctrl+A (Mac: Cmd+A) and then Delete.
   **If you have flows of your own, do not do this**, but follow [chapter 5](#5-next-to-your-own-flows-or-dashboard).
5. Import the new file: menu ☰ > *Import* > *select a file to import* > **Import**. If you see *already exist*, click *Cancel* and repeat steps 3 and 4.
   With *Import copy* all tabs exist twice and two copies of RESS are in control at the same time.
6. Click **Deploy**.
7. Refresh the dashboard in every open browser (Ctrl+F5) and check the new build number at the bottom of the side menu. Then go through the five checks of chapter 3.

| You come from | Keep in mind |
| --- | --- |
| build 80 | Your settings stay and the access module remains 1.5.1. New field: **Change start time from** (*Settings* > 2). It is set to € 0.02 by itself; there is nothing to fill in. The plan uses the charging power reached as soon as at least 3 charge quarters have been measured in the last 7 days |
| build 79 | Your settings stay, there is nothing to fill in and the access module remains 1.5.1. If the battery is charging or discharging according to the plan at that moment, wait until the block has finished. Below the bar on the *RESS* page there is now a **Sequence** button. The comparison starts with the first full quarter after updating; for earlier quarters you only see the measurement |
| build 78 | **You can skip build 79**: import this build directly |
| build 78 | Your settings stay and there is nothing to fill in. If the battery is charging according to the plan at that moment, wait until the block has finished. There is a new access module, 1.5.1, only for the new name of backups: in the pop-up *New access module* click **Install from the dashboard** and then switch Node-RED off and on again once on the GX. You can also choose *Later*. Backups with the old name stay in the list and still work |
| build 77 | **You can skip build 78**: import this build directly |
| build 77 | Your settings stay. There is a new access module, 1.5.1. The dashboard opens *Settings* by itself with the pop-up *New access module*: click **Install from the dashboard** and then switch Node-RED off and on again once on the GX. You can also choose *Later*: only the battery level from the car and the new storage rules for the SD card do not work yet then |
| build 77 | *Settings* looks different: every section opens with a click on its heading. *GX limits* and *ESS mode on the GX* are now in column 4. *Look back to* is now called *Keep on the Cerbo*, and the storage time of the logbook is now *Keep on the SD card* and applies to everything on the card |
| build 77 | If you get a solar bonus up to a maximum per year, enter it in *Settings* > 2 > *Maximum solar bonus per year*. Also check whether your export formulas for 2027 still contain VAT or energy tax; RESS does not change your formulas itself |
| build 76 | First check in *Settings* > 4 that **Battery capacity** has been entered (at least 1 kWh). If it is 0, RESS makes no schedule and the battery stays in standby until you enter the size of your battery; you get a message about it. Three fields in column 2 are gone because they no longer did anything. There is nothing else to do: your settings stay. There is a new access module, see the line above |
| build 75 | There is a new access module, 1.5.1, for *Forgot your PIN?*. The dashboard opens *Settings* by itself with the pop-up *New access module*: click **Install via the dashboard** and then switch Node-RED off and on once on the GX. Everyone then logs in again; RESS asks for a date of birth and a security question. You can also choose *Later*. With the old module everything keeps working as before. Smart charging now charges without breaks, at 6 A in the most expensive quarters, and the charger goes back to *Off* after charging. Your settings stay as they are |
| build 74 | Your settings stay. New are *Keep charging from SoC* (100%), *Keep charging car after 100%* (60 minutes) and two switches for automatic adjustment (on). The access module goes to 1.5.1, see the line below |
| build 73 | **You can skip build 74.** When importing and after a restart RESS never again changes a value you entered. Make a backup before deleting the tabs (*Settings > 7. Data* > **Backup**) and check once afterwards that all values in *Settings* are right, especially the connection limit, the powers, the battery capacity and the formulas. Build 73 could fill in default values on a slow start; if they are still there, enter your own values again |
| build 73 | Are formulas for 2027 in use while it is still 2026? Put your 2026 formulas in the regular fields (*Settings* > column 2) and those for 2027 under *Formulas from a date*, with 1 January 2027. Then use *Repair amounts in Statistics* to recalculate the days that were calculated with the wrong formulas |
| build 73 | There is nothing to fill in. Import at a moment when the battery and the car are not charging. After the first start RESS fetches today's and tomorrow's prices right away, also late in the evening. From then on they are kept when Node-RED restarts |
| build 73 | There is a new access module, 1.5.1. With the old one (1.2.8) backups, importing and the copy on the SD card keep working; only the logbook and the car's charging charts are then not written to the card. The dashboard opens *Settings* with the pop-up *New access module* by itself: click **Install from the dashboard** and then switch Node-RED off and on again once on the GX |
| build 73 | *Weekly full charge* is off. If you want the battery to balance every week, switch it on under *Settings* > column 4 and choose a preferred day |
| build 72 | **If you have the tab *Victron custom laadplanner*, delete it after importing.** RESS now runs the charge timer itself; a running timer continues. As long as the old tab is there, RESS does nothing with the timer and the *EV Charger* page says so |
| build 72 | There is a new access module, 1.5.1. The dashboard opens *Settings* with the pop-up *New access module* by itself: click **Install from the dashboard** and then switch Node-RED off and on again once on the GX. Without it you cannot create, restore or import a backup; everything else keeps working. If you do not use the access module, there is nothing to do |
| build 72 | *Statistics* now shows amounts. For earlier days RESS fetches the prices itself and uses your current formulas; this starts a few minutes after the start. If a day cannot be completed, you only see kWh |
| build 72 | **Around 1 January 2027:** your own formulas do not change by themselves. If the refund of energy tax on feed-in ends for you, remove it from both sales formulas (*Settings* > column 2) and check the amount of the energy tax |
| build 71 | See the lines above |
| build 70 | Update the access module as well, see the lines above. There is nothing else to set. A charging schedule that has not been started with *Start timer* is dropped; a running timer or charging session simply continues. Refresh every open browser with Ctrl+F5 |
| build 69 or older | Update the access module to version 1.5.1: *Settings > 5. Access* > *Update module to 1.5.1*, then switch Node-RED off and on again once on the GX. Without it you cannot create or import a backup. The *First-time setup* pop-up does not appear: your settings simply remain in force. *Adjust automatically* for the system efficiency is off |
| build 68 or older | There is now a main switch *RESS AAN/UIT* (on/off) on tab *0. Toegang*. It is on after the update |
| build 62 or older | If you use the access module, update it to version 1.5.1 as well, see [chapter 6](#6-access-module-login-optional) |
| build 60 or older | The schedule now continues across days. *Minimum block difference* and the maximum number of quarters per cycle no longer exist |

New fields get a default value by themselves. After the update, check under *Settings* whether it suits you.

**Back to the previous build:** do steps 3 to 7 with the previous `RESS-Node_Red-Dashboard` file. You find it in the history of the `flows/` folder, or use
your backup if you have no flows of your own. Build 68 or older always switches RESS on. Up to build 77 the flow file is called `alle-flows_buildN_….json`.

**After a Venus OS update** flows, packages and settings stay in place. Only the root password is reset; you need that only for SSH.

## 5. Next to your own flows or dashboard

RESS can run next to your own flows. Always make a backup first.

- **Your own flows that control the same things must be off:** the grid setpoint, the minimum SoC, charge and inverter limits, Dynamic ESS and the EV charger. Otherwise they work against each other.
- **Your own Dashboard 2.0** (`@flowfuse/node-red-dashboard`): the RESS pages appear in the same side menu as your own pages. The address and name of your own dashboard stay the same.
- **Old dashboard** (`node-red-dashboard`, address `/ui`): it simply keeps working alongside.

**The first time:** follow chapter 2. Because you already have Victron nodes, you get the *already exist* question. Choose **View nodes…** and **Import selected** and leave the tick boxes as they are.

**Updating:** in step 4 of chapter 4, delete only the config nodes of RESS. Click them while holding Ctrl and press Delete:

- the pages Energiebeheer, Statistieken, RESS, Laadpaal, JK-BMS, Accugezondheid and Instellingen, and the groups that belong to them;
- the theme *Victron ESS Thema* and the MQTT broker *Cerbo (localhost) app-koppeling*;
- the dashboard *Victron ESS Dashboard*, only if none of your own pages belong to it.

Leave *Victron Energy Client* and everything of your own in place. Then choose **View nodes…** and **Import selected** when importing.

## 6. Access module (login, optional)

Without this module the dashboard works without login for everyone in your network. With the module you log in as Administrator (everything), User (operate, no Settings) or
Guest (view only). The GX checks this itself, not just the browser. The latest version is **1.5.1**, for every build from 63.

**From the dashboard** (from build 70, no root password needed): *Settings > 5. Access* > **Install module** or **Update module to 1.5.1** > *Install from the dashboard*. RESS first backs up
existing files. Then switch Node-RED off and on again once on the GX. In a new installation this is step 1 of the pop-up. You only need the rest of this chapter if that fails or if you want to do it yourself. The button installs two files: the module and the file for QR codes. If only the latter goes missing later, the button **Install the QR file** appears.

**Doing it yourself: SSH access first.** Follow [Victron: root access](https://www.victronenergy.com/live/ccgx:root_access) to create a root password and switch on *SSH on LAN*.

**Installing**

1. Copy both files from the [`cerbo/`](cerbo/) folder to the GX:

   ```sh
   scp cerbo/ress-toegang.js cerbo/ress-toegang-qrcode.js root@<IP address>:/data/home/nodered/.node-red/
   ```

2. On the GX, open (or create) `/data/home/nodered/.node-red/settings-user.js` and add the module. If there is already something in it, leave that and only add the line with `require`.
   If it already contains `dashboard` or `functionGlobalContext`, you have to merge them.

   ```js
   module.exports = {
       ...require('./ress-toegang.js'),
   };
   ```

3. Restart Node-RED: `svc -t /service/node-red-venus`, or switch Node-RED off and on again on the GX.
4. If *Settings > 5. Access* no longer shows *The access module is not installed*, it works. As long as access is off, nothing else changes.

**Putting it to use** (after the *First-time setup* pop-up, steps 1, 3 and 4 are already done)

1. *Settings > 5. Access > Accounts*: create at least one administrator, with a PIN of 4 to 8 digits.
2. Optional: *Update Authenticator* > *New*, scan the QR code with Google or Microsoft Authenticator and confirm with *Link*. Then switch *Enable Authenticator* on.
3. Node-RED, tab *0. Toegang*: click **Toegang AAN** (access on). This is only possible once there is an active administrator.
4. Switch **Ask for PIN** on in *5. Access*.

**Updating:** with the button in *5. Access*, or copy `ress-toegang.js` again and restart Node-RED. Accounts and codes stay; anyone who was logged in has to log in again.

**Forgot your PIN** (from access module 1.4.0). Try this in order:

1. *Forgot your PIN?* on the login screen, with your date of birth and your security question. An administrator can only do this if the Authenticator is on.
2. *I don't remember*: an administrator then creates a temporary PIN for you.
3. Through Node-RED, for example if the only administrator has lost the PIN. On tab *0. Toegang*, click **Toegang UIT** (access off). Open the dashboard, go to *Settings > 5. Access > Accounts*, click ✎ next to your account, enter a new PIN twice and click *Save*.
   Then click **Toegang AAN** (access on) in Node-RED straight away: as long as access is off, anyone in your network can operate the dashboard.

**Emergency access:** Node-RED, tab *0. Toegang*, **Toegang UIT** (access off). If that does not work, remove the line with `require` from `settings-user.js` and restart Node-RED.
To erase everything: delete `ress-toegang.json` and restart. More about logging in is described in [7. Access](README.md#7-access).

**View demo on the start screen** (optional): also copy `demo/ress-dashboard-demo_Pre-release-1.0.0_build81_2027-01-01_1649.html` to the same folder on the GX and name it `ress-dashboard-demo.html` there, without the build number. Without that file the link is not shown. The demo only shows invented data and cannot reach your dashboard.

## 7. Troubleshooting

| What you see | What to do |
| --- | --- |
| *Unknown nodes* or *missing node types* when importing | Install `@flowfuse/node-red-dashboard` ([chapter 1](#1-preparation)) and click *Deploy* again |
| Victron nodes show *no config* or not connected | Drag one Victron node onto a tab, delete it again and deploy |
| The *First-time setup* pop-up stays at the access module | Switch Node-RED off and on again once on the GX. If that does not help, follow *Do it yourself via SSH* ([chapter 6](#6-access-module-login-optional)) |
| *Cannot GET /dashboard* | Check the package and click *Deploy*. If you have a dashboard of your own, use its address |
| Tabs or pages appear twice | *Import copy* was used. Delete all RESS tabs and config nodes and import again ([chapter 4](#4-updating-an-existing-ress-dashboard)) |
| No prices | Check the internet connection of the GX and use *Test* under *Settings > 6. APIs* |
| EV charger, JK-BMS or app stays empty | Switch MQTT on on the GX and check that the device is listed in the GX menu |
| The inverters do not follow RESS | Check *ESS mode on the GX* (column 4), whether Dynamic ESS is off and whether another flow is also in control |
| *RESS is off* on every page | Node-RED, tab *0. Toegang*: click **RESS AAN** (on) |
| Old screens after updating | Refresh with Ctrl+F5, or close the dashboard and open it again |

## 8. Data, backup and removal

Everything is stored on the GX in `/data/home/nodered/.node-red/`: `ess_dashboard_instellingen.json` (settings, token and keys), `ress_hoofdschakelaar.json`, `ress-toegang.json` (accounts),
`ess_accu_gezondheid_a.json` and `_b.json`, and the folders `ress-statistieken/` and `ress-backups/`. For a complete backup, copy these files over SSH. Do not share them: they contain keys.
`ress_geheugen.json` belongs to it as well: it holds the prices, the plan and the latest notifications and warnings for after a restart. You do not have to copy it; if it is missing, RESS fetches everything again.
From build 75 `ress-statistieken/` also holds the car's charging charts (`laden_YYYY-MM.jsonl`, a few MB per month at most). With access module 1.3.0 they are copied to the SD card at night as well.

**How long everything is kept** (from build 78, with access module 1.5.0) is set in *Settings > 7. Data*. By default 1 year on the Cerbo and 5 years on the SD card. After that the oldest month is removed; from the Cerbo only once that month is on the card, and from the card earlier only if it is 90% full. RESS never deletes backups.
The card also holds what the car reports through an OBD2 dongle, in `ress-backups/auto/`, without the chassis number. The reader key and the chassis number are only in `ress-toegang.json` and are not part of a backup: on another Cerbo you create a new key and link the dongle again.

**Backup of the settings** (from build 73): *Settings > 7. Data* > **Backup**. You keep it on the Cerbo itself (at most 5), on a USB stick or SD card, or you download it. It is encrypted with the Administrator's PIN.
You restore it from the same list, or on another Cerbo with **Import**. Files you exported with build 70, 71 or 72 remain usable.

**Files ending in `.tmp`, `.kapot` or `.onleesbaar`** are made by RESS itself. `.tmp` is a file that is just being written. If a file could not be read, for example after a power cut, RESS keeps it as `.kapot` (statistics)
or `.onleesbaar` (settings) instead of writing over it.

### SD card for backups and a copy of your history (optional)

If there is an SD card in the GX, RESS puts a copy of your statistics on it every night and you can keep backups on it. The GX remains the source: everything also works without a card. A microSD or microSDHC card up to 32 GB is suitable.
The GX then also writes its own VRM log files to the card, about 25 MB per month ([Victron](https://www.victronenergy.com/media/pg/Cerbo_GX/en/vrm-portal.html)).
From build 74 RESS also keeps a logbook on the card, in `ress-backups/logboek/`: about 150 MB per year. This needs access module 1.2.9. You open it with *Settings > 7. Data* > **Logbook**.

On a card with FAT or exFAT, the way you buy it, only the GX itself can write and RESS cannot. So prepare it once as ext4, with a folder of its own for RESS.

> **This erases everything on the card.** A Windows PC cannot simply read an ext4 card afterwards; you download your backups from the dashboard.

1. Log in to the GX as root with SSH, see [chapter 6](#6-access-module-login-optional).
2. Put the card in the GX and look up its name: `mount | grep /run/media`. You see, for example, `/dev/mmcblk0p1 on /run/media/mmcblk0p1 type vfat`. Use exactly that name below: another name may be the internal memory of the GX.
3. Leave the card in and choose *Settings > VRM* > **Eject** for the storage on the GX. Check with `mount | grep mmcblk0p1` that nothing appears any more. If you skip this, you get *target is busy* or *is mounted*.
4. Format the card: `mkfs.ext4 /dev/mmcblk0p1`, and confirm with `y`.
5. Take the card out and put it back in. `mount | grep mmcblk0p1` now shows `type ext4`.
6. Create the folder and give it to Node-RED:

   ```sh
   mkdir -p /run/media/mmcblk0p1/ress-backups
   chown nodered /run/media/mmcblk0p1/ress-backups
   ls -ld /run/media/mmcblk0p1/ress-backups
   ```

   The last line shows `nodered` as the owner.
7. Within a few minutes *Settings > 7. Data* > *SD card* shows *in use*. If you removed the card from use there before, click **Use SD card again**.

The rights are stored on the card itself, so they remain after a restart, a Venus OS update or reinserting the card. Another card has to be prepared again. RESS only writes in `ress-backups` and leaves everything else on the card alone.
The same applies to a USB stick; its name is then `sda1`, for example. Taking the card out: *Settings > 7. Data* > **Remove SD card** and wait for *You can take the card out*.

**Removing**

1. Node-RED, tab *0. Toegang*: click **RESS UIT** (off) and wait until it says *losgelaten* (released). The GX then has its normal values back.
2. Delete the tabs and config nodes as in steps 3 and 4 of [chapter 4](#4-updating-an-existing-ress-dashboard) and click **Deploy**.
3. If you use the access module, remove the line with `require` from `settings-user.js` and restart Node-RED.
4. Only delete the files above if you no longer need the data.

## 9. Away from home via a VPN (optional)

At home you open the dashboard directly. When you are away, a VPN lets you do that safely: a protected connection between your phone or computer and the GX. With **Tailscale** on the GX itself you do not need an extra device.

> **This is not part of Venus OS and does not come from Victron.** Victron was working on its own version, but that project was [cancelled](https://community.victronenergy.com/t/tailscale-update/32304). SetupHelper and TailscaleGX are made by a user. You install them at your own risk. TailscaleGX works on Venus OS v3.86 (seen in December 2026). RESS also works without them.

1. Create a Tailscale account and install the Tailscale app on your phone or computer. Sign in there.
2. Install [SetupHelper](https://github.com/kwindrem/SetupHelper) on the GX. Download the file `venus-data-SetupHelperInstall.tgz` from that page and do not unpack it. Put it in the root folder of a freshly formatted USB stick, plug the stick into the GX and restart the GX. Remove the stick as soon as you see the GX screen again. Do not use the RESS SD card for this, because you would have to erase it. You can also install over SSH, the commands are on the same page.
3. Switch the GX back to the old interface (*Classic UI*), because the menus of SetupHelper and TailscaleGX are only there. Log in to the GX over SSH and enter this command: `dbus -y com.victronenergy.settings /Settings/Gui/RunningVersion SetValue 1`. Then open `http://<IP address of the GX>/gui-v1/` in a new tab of your browser. With `SetValue 2` you switch the new interface back on later.
4. On the GX, open *Settings > Package manager*, at the very bottom in the *Classic UI*. Choose *Inactive packages* and then `TailscaleGX`. If [TailscaleGX](https://github.com/kwindrem/TailscaleGX) is not listed, choose *new* and enter: name `TailscaleGX`, user `kwindrem`, version `latest`. Then choose *Proceed*.
5. On the GX, go to *Settings > General > Remote access via tailscale* and turn on *Allow remote connections*. This menu only exists in the *Classic UI*. For the new UI there is a separate page, [VenusOS-TailscaleUI](https://github.com/florent1080/VenusOS-TailscaleUI), which only works with certain versions of Venus OS.
6. Open the link shown on the screen and connect the GX to **the same** Tailscale account. The GX then shows its Tailscale address.
7. In Tailscale, turn on [*Disable key expiry*](https://tailscale.com/kb/1028/key-expiry) for the GX. Otherwise you have to sign the GX in again after a while, by default after 180 days.
8. Turn on Tailscale on your phone or computer and open `https://<Tailscale address of the GX>:1881/dashboard`.

- **App**: enter the same address under *Instellingen > Verbinding > VPN* (settings, connection). The app uses MQTT, port 1883, or 8883 with TLS. MQTT must be on on the GX.
- **Do not open ports in your router.** It is not needed, and it would make the GX reachable for everyone on the internet.
- **Your PIN still applies.** A VPN does not replace the [access module](#6-access-module-login-optional). Turn on *Ask for PIN*, because every device with your Tailscale account can reach the GX.
- **After a Venus OS update**, SetupHelper reinstalls its packages automatically. Do check afterwards that the connection works.
- **IP forwarding** in TailscaleGX can stay off. You only need it to reach other devices at home through the GX, and it costs processing power.
