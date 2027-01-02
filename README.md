**English** · [Nederlands](README.nl.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · [Español](README.es.md)

# Victron RESS – Node-RED dashboard for the Cerbo GX

Node-RED flows for a Victron Cerbo GX that can switch between **VRM Dynamic ESS (DESS)** and its own schedule of
quarter-hour blocks (**RESS**) based on the EnergyZero quarter-hour prices. They come with a dashboard (Node-RED Dashboard 2.0)
with six pages, a link to the [RESS app](https://github.com/Robje72/RESS-App) over MQTT, an EV charger page with timer and costs, and a JK-BMS page.

> **Note:** this README describes <!--versie-->Pre-release 1.0.0<!--/versie--> · Build <!--build-->81<!--/build-->. All screenshots are from builds 78, 80 and 81, made with sample data. Parts that have not been built yet are marked **(planned)**.
>
> The dashboard itself is available in English, Dutch, German, French and Spanish; the screen words in this README are the English ones from the dashboard. The screenshots show the English dashboard.

> **Installing or updating?** Follow [INSTALL.md](INSTALL.md): from an empty GX to a working dashboard, updating an existing dashboard, and the access module.

### Demo in the browser

[`demo/ress-dashboard-demo_Pre-release-1.0.0_build81_2027-01-01_1649.html`](demo/ress-dashboard-demo_Pre-release-1.0.0_build81_2027-01-01_1649.html) is the complete dashboard in one file. Download it and open it in a browser; no installation or internet needed.

![Demo in the browser](docs/readme/0c-demo.png)

- The real flows and screens of this build run in the browser on a simulated installation: a 16 kWh home battery, solar panels, an EV charger with a car and a JK-BMS. The data and prices are made up and nothing is controlled.
- At the bottom you play a sunny summer day: start, pause, speed up (to 900×) and move the slider to any moment, also back.
- All buttons, settings, the learning session, History and the guide work on the simulated battery, in five languages.
- With **Simulation** you change the weather, connect the car, switch on 3 kW of extra consumption or view the dashboard as Administrator, User or Guest.

### Latest changes

| Build | Changes |
| --- | --- |
| 81 | **Calmer plan**: at night the start times for charging and discharging sometimes changed every few minutes between quarters with almost the same price. Now the plan only changes when that gives enough benefit in total, or when the battery would otherwise run empty. You set the limit with *Change start time from* (*Settings* > 2), € 0.02 by default. **Correct charging power**: the plan uses what the battery really reached in the last 7 days, if that is less than the power you set. **Logbook**: a line when charging is planned but the battery does not charge. **App link**: the new setting and the charging power reached |
| 80 | **Sequence** (*RESS* page): a pop-up with all past quarters of a day. For each quarter you see what was planned and what really happened: mode, kWh of the battery, solar, consumption and SoC, with the reason if it went differently. At the top are the totals and the difference over 7 days. **Warning**: if 2 planned charging or discharging quarters in a row fail without a known reason, a pop-up appears on every page. **Out of step**: if solar, consumption, charging or discharging deviates in the same direction on 5 of the last 7 days, you get a notification. **Solar panels**: the measured efficiency, now and a year earlier. RESS does not change any settings because of this. **App link**: the warnings and the Sequence are ready for the app |
| 79 | **Battery follows the charging plan again**: when a charge block reached its target and RESS then added quarters to it, the battery did not charge in those new quarters. That is fixed (bug since build 74). **Charge and discharge blocks in the app**: past blocks show the kWh that was really measured; they often said 0.0. **Backup**: the file name now starts with `RESS-Backup` and contains the version name and build number. Old backups still work. **Access module 1.5.1**, only needed for the new name |
| 78 | **Settings**: every section opens and closes with one click, and stays that way as long as you are logged in. *Formulas from a date* is now in a pop-up. **External devices** (new column 9): for example an ESP32 at your heat pump or ventilation announces itself, and once you have linked it RESS shows what it measures. **Battery level of the car**: with an OBD2 dongle in the car and an ESP32 as a reader, RESS fills in *Battery at start* for *Smart charging* itself. **Solar bonus**: enter how many kWh per year your supplier pays for; after that RESS uses the regular export formula. **Storage**: choose separately how long data stays on the Cerbo and on the SD card, and see when it will be almost full. The Cerbo only deletes a month once it is also on the card. **Statistics**: the legend now also shows the total of each type. **Keyboard**: the side menu and locking need a second press that you hold for half a second; the *Logbook* works with the arrow keys. **Fetching from VRM** shows what goes wrong and from which date there is data. **Access**: a missing file for QR codes is put back with one button. **Flows**: all groups are closer together and no longer fall outside the view. **Access module 1.5.0**; with an older module everything else keeps working. **Version name**: the dashboard is now called Pre-release 1.0.0. The build number simply keeps counting. The file with all flows is now called `RESS-Node_Red-Dashboard_…_buildN_….json` |
| 77 | **Statistics**: the buttons Yesterday, Today, Tomorrow, Week and Month and the date of *History* stay in view when you scroll down. **Inverter efficiency** (*Battery health* > *Per month*): how much is left when charging and when discharging, per month and per power level. **Battery capacity** (*Settings* > 4) must be at least 1 kWh. If it is still 0, RESS does not change it by itself: you get a message and the battery stays in standby until you enter the size. **Cleaned up**: *Minimum block difference*, *Max discharge quarters per cycle* and *Max charge quarters per cycle* had done nothing since build 61 and are gone, as is the old planning per day. The result of the schedule stays the same. **App link**: the app sees which build is running and receives the efficiency per month. **Demo**: the file name contains the build number |
| 76 | **Smart charging without breaks**: the car starts at the best moment and keeps charging until the target. In the most expensive quarters it drops to 6 A instead of switching off, so the car stays awake. Balancing after 100% is also done at 6 A. **Charger back to Off**: when charging is done, the *Timer mode* goes back to *Off* by itself. Balancing also no longer stops too early when the charger reports *Charged*. **Backup offered**: on a new installation or a reset Cerbo, RESS asks whether you want to restore a backup it found, and then whether your history may be restored from the SD card too. **Forgot your PIN?**: with your date of birth and a security question you choose a new PIN yourself. If you no longer remember those, the administrators get a notification and create a temporary PIN. **Access on the road**: instructions for a VPN with Tailscale. **Access module 1.4.0**; with an older module (from 1.2.8) everything else keeps working |
| 75 | **Replaces build 74.** **Your settings stay**: when importing and after a restart RESS never changes a value you entered. **Formulas from a date** (*Settings* > column 2): enter the formulas for 2027 in advance; they take effect by themselves on the day you choose. **Repair amounts**: if your formulas were wrong, RESS recalculates the amounts in *Statistics*, only when you click it. **Automatic adjustment** can be switched off for *Night consumption* and for the *Maximum charging time at 100% SoC*. **Home battery**: charging on to the highest voltage only starts from a percentage you choose, 100% by default. **EV charger**: charging no longer stops too early at the status *Charged*. The car is only done when it has drawn almost no power for 5 minutes, and after 100% it may keep charging to balance its cells (60 minutes at most by default). If it does not start, RESS tries again a few times. If it charges more slowly than chosen, the reason is shown. **RESS**: the block bar shows in pink when the car charges. **History**: a chart of the car's charging power per 10 seconds. **Access module 1.3.0**; with an older module (from 1.2.8) backups and the SD card keep working |
| 74 | **Tomorrow's prices** are fetched automatically again, every full hour from 13:00 up to and including 21:00; after that you can request them yourself with *Recalculate Prices and Blocks Now*. **Restart**: prices, solar forecast, manual mode and notifications are kept when Node-RED restarts. **Watchdog**: if prices or the solar forecast are missing, you read why, when RESS tries again and what the battery does meanwhile. **Weekly full charge** (*Settings* > column 4, off by default): once a week to 100% to balance the cells, on a day you choose. If that day is expensive and no charging session is planned, RESS moves it, and you see why. **Logbook on the SD card**: what RESS planned, did and reported, to look up and download per day. **Statistics**: a started charging schedule of the car counts in the forecast, and *History* starts closed. **Fixed**: with several charge blocks on one day each block has its own charge target, and *Smart charging* only calls a price estimated when it is. Access module 1.2.9 (only needed for the logbook) |
| 73 | **Amounts in Statistics**: every tile now also shows what it cost or earned, with the average price per kWh, for Yesterday, Today, Tomorrow, Week and Month. **Backup** (was *Export*): keep up to 5 backups on the Cerbo, or on a USB stick, SD card, computer or phone, and restore them from the same list. **SD card**: a copy of your history every night, a pop-up if something is wrong or the card is 75% full, and *Remove SD card* to take it out safely. **Charge timer built in**: the separate flow *Victron custom laadplanner* is no longer needed. **Smart charging** shows only what you need for each timer mode, just like the app. **Tariffs 2027**: new default formulas without energy tax on feed-in; your own formulas do not change. **Safer**: files no longer break if the power fails while writing, and every command from the app that installs or stores something requires an Administrator. Install access module 1.2.8 (pop-up in the dashboard) |
| 72 | **Import** is now on all three screens of the first-time setup and, until an Administrator has logged in for the first time, also on the login screen. You see every difference separately, or *No differences*, and nothing changes until *Are you sure?* and *Continue*. **New access module**: as soon as a build brings a newer module, the dashboard opens *Settings* with a pop-up to install it. **Smart charging**: *Start timer* right after a change calculates first and then starts with the new values. **App link**: importing is also possible on a Cerbo that has no Administrator yet. **Access module 1.2.7** |
| 71 | **Faster**: the planner calculates about twenty times faster, with the same result. Buttons and times respond immediately again; the message *No answer from the Cerbo* only appears when the Cerbo really does not answer. **EV charger**: *Timer mode*, times, 10 or 16 A and the smart charging details are only saved when you press *Start timer*. If you do not start, everything returns to the default as soon as you change pages or refresh. *Saved* appears immediately and messages are larger and in the middle of the screen. **Energy management**: during standby, *Active mode* shows when the next charging or discharging starts. **Statistics** moves on to the new day by itself at midnight. **Settings** fill in again by themselves after a lost connection, and you can only save once the fields are filled. After a reload the previous data is shown right away |
| 70 | **First-time setup**: an empty Cerbo starts with a pop-up in three steps (access module, Administrator with PIN, inverters and connection). Until those are done the battery stays on standby and the other pages stay closed. **Quick setup** (Settings > 1): RESS recognises the inverters on the Cerbo and calculates the grid limit and the power values. **Export and import** (Settings > 7): all settings in one file, encrypted with the Administrator's PIN. **Access module 1.2.6** can be installed or updated from the dashboard; the start screen has *View demo*. **System efficiency** of the solar panels adjusts itself (switch, Settings > 6). **Faster**: all pages are loaded in advance after signing in, every page shows *Loading…* while there is nothing yet, and the Cerbo calculates less. **EV charger**: every click shows that it arrived, and why something is not possible. **Recalculate Prices and Blocks Now** shows a pop-up with the result. **Statistics**: arrow left/right only changes the period; Grid is red in the History charts, green under Solar yield. The end of the day is 00:00 everywhere, every standby quarter has its own line and the sign-out button shows the role. **App link**: first-time setup, quick setup, export, import and system efficiency; planned charge quarters no longer show 0 kWh; no old schedule while RESS is off |
| 69 | **Main switch RESS** (Node-RED, tab 0. Toegang, top group): switches off the whole dashboard with all its functions. RESS releases the inverters properly and checks that, Victron controls the battery itself and the statistics keep measuring. The screen then shows whether Dynamic ESS is on and today's figures. **Schedule**: RESS always keeps enough for the house until the next charge, looks 48 hours ahead for that and shows a provisional schedule based on average prices after the last known price. **Learning session**: while the battery is being tested, all other buttons on all pages are grey, with an explanation when clicked; if the car is charging, the learning session does not start. **Settings > 8. Refresh**: the same intervals for dashboard and app, with the usage of both. **App link**: the expected battery line is correct again, and the app gets the state of the main switch, the learning session and the provisional schedule. **Statistics**: the outdoor temperature is stored per quarter for later use |
| 68 | **Settings > 8. Refresh** (new column): choose how often each page, the app and the solar forecast are refreshed, with the measured data usage per choice and a daily total. *Only refresh the open page* is on by default and saves about two thirds of the data of an open dashboard. **Smart charging** stays on after a restart of Node-RED, and the timer of the app can no longer disturb a running session. **Statistics > Tomorrow** now says whether the prices are still missing, the schedule is still being made, or the price difference is too small for a cycle. **App link**: view and operate smart charging, every day of History, the forecast for today and tomorrow, solar to the battery per quarter, Battery health with the learning session (planning, starting and settings need an administrator's PIN) and Refresh. Showing this in the app requires an app update. **README**: English screenshots and new images |
| 67 | **Battery health**: new page that fits on one PC screen, with the steps, the cost and a chart of power, current and voltage from the inverters. The learning session discharges at full power (*Discharge day max*) and charges as fast as allowed at that moment. Choose *Fastest*, *Cheapest* or *Start now*; the time without a reserve is shown in red. **Smart charging**: the expected percentage is now right at 10 A and at 16 A, also before the start. **RESS**: half yellow quarters where solar goes into the battery. **Statistics**: order *Yesterday, Today, Tomorrow*; *Tomorrow* is grey until the prices are known; in *History* one part is open at a time. **Settings**: column 1 fits on the screen again (explanation behind the **?**), calculated fields have a light fill. **Side menu**: *Lock* and *Sign out* with the arrow keys too. The manual is as wide as one Settings column. Last translations added, also of notifications |
| 66 | **Translations completed**: *Statistics > History* is now fully in the chosen language (also the date, the charts and the tables on a phone), as are the labels *Battery*, *Inverters*, *Grid*, *External control (ESS)*, *Manual Standby* and the heading of the battery analysis on Energy management, and the days and the source line in Statistics. **EV charger on a phone**: the *Smart charging* button and the other timer modes fit on the screen |
| 65 | **Guide in the dashboard**: the **?** at the right of the top bar opens a panel with help per page (the part is pointed out on the screen), step-by-step guides with *Walk me through it*, messages, keys and a search box. Every field in Settings has a **?** with an explanation, the current value, the default and the limits. In five languages. **Battery health** (new page): health, capacity, efficiency and internal resistance of the home battery, measured with a *learning session* (completely full and empty once at a fixed power) and continuously per month. **App link**: the schedule now also contains the expected solar yield per quarter (`zon`, kWh). **Translations**: the standby mode has the same name everywhere. Smart charging now fits on a phone |
| 64 | **Smart charging with car profile** (EV charger, timer mode *Smart charging*): plans the car alongside the home battery in the cheapest quarters until *Ready at*, with car profiles (name, usable capacity, loss that is learned over time), *Battery at start*, *Charge to* and the choice *10 A alongside the home battery* or *16 A, car first*; solar counts as free. Summary, chart and charging periods; proposal *use the home battery for the car* when it pays off; with too little time a pop-up with 16 A, a later end time or *Start anyway*. The car, start level and target also apply to Start/stop and the charging proposal. **Battery control while the car charges**: in standby the setpoint goes to the connection limit and the DVCC max charge current to 0 A (the battery does not charge or discharge into the car), except with surplus solar; when discharging, the inverter is limited to the planned power. **History** in Statistics: look back at any day with a calendar, totals and expandable parts (home battery, car, household use, solar, grid, electricity prices, battery data and notifications). **Energy management > Active Mode**: a separate line per device (home battery, EV charger, solar yield), also when idle. **(Dis)charge plan (live)**: the next charge and discharge quarters, expandable. **RESS chart**: the actual SoC as a solid line in the elapsed time. **Price of the energy in the battery**: weighted average of what was charged (was the price of one quarter). **Charge target without discharging** removed. **Keyboard**: 2x quickly arrow right locks the dashboard; **?** at the right of the top bar with all keys. Statistics *Tomorrow* sometimes stayed *busy*; fixed. Build number on the login screen (with access module 1.2.4) |
| 63 | **Enough left for the house after discharging**: the rolling schedule sets per cycle the SoC at which discharging to the grid stops (the lower limit), and the control now respects it (up to build 62 the control spread all energy above the *Discharge minimum SoC*, including what the planner had kept for the house). Household use during discharging is included. New in Settings > 1: **Household use margin** (default 10%) and the switch **Always keep enough for the house** (default off; on = after discharging always enough for the expected use until the next charge, even if exporting earns more). Shown in *Schedule (rolling)* (e.g. *23% = 3.9 kWh for the house until Fri 01:15*) and in the battery analysis (*After discharging*). **Charge quarters**: the planner used the charge power minus household use and minus efficiency, while the battery gets the full charge power (the house is supplied from the grid); it therefore planned 2 to 4 charge quarters too many, also in more expensive hours. Now: the full charge power, only less when the connection limit minus household use is tighter; no separate charge quarter for the last bit to 100%. **Fetching prices**: tomorrow's prices only from 13:00, every full hour up to 21:00; then one more attempt at 06:00 and if needed one at 13:00 (see [Fetching prices](#fetching-prices)). No round at 16:30 and no repeat every 15 minutes any more. **App**: the account list is sent to the app again after every change (before only when Node-RED started) |
| 62 | **App login with Authenticator before the PIN** (with access module 1.2.3 and app build 75 or newer): tab 6.0 passes the Cerbo's `bewijs` (proof) to the app with `alleenCode`; the code then no longer has to be valid when the PIN is entered (5 minutes). Otherwise the same as build 61 |
| 61 | **Rolling schedule**: cycles are no longer planned per calendar day but over one timeline from now to the last known price (today and tomorrow), from the current SoC. Per quarter the planner chooses charge, discharge or standby with the highest return; midnight plays no role (charging can run from 23:00 to 06:00, for example), charging and discharging need not be contiguous (standby quarters in between), every (partial) discharge is followed by the cheapest charge and every (partial) charge by the most expensive discharge. Discharge only if the cycle margin is at least the minimum cycle difference and at least 1 kWh. Solar and consumption forecasts are included. *Charge target without discharging* stays: if the battery does not get above that target in the next 24 hours and there is no discharge, charge in the cheapest quarters between 00:00 and 09:00. Recalculated every 5 minutes; the running quarter is kept. **Energy management**: *Schedule (rolling)* with all cycles in a table (Charge, Discharge, Trough, Peak, Margin, SoC), on narrow screens per cycle. **RESS chart**: cycle brackets above the chart and the expected SoC as a dotted line. Fixes: charge block not executed because a standby block of another cycle overlapped it |
| 60 | **Forecast in Statistics**: with *Today* the current and coming hours are hatched and therefore a forecast, with the expected SoC as a dotted blue line from the current SoC. Solar from the solar forecast, consumption = the average of the same quarter over the past 7 days, battery charge/discharge according to the RESS schedule plus the surplus or shortage. New button **Tomorrow**: the whole day as forecast, with the grid per hour. **ESS**: below the Min SoC estimate *Solar expected: today X kWh more · tomorrow Y kWh*. **App**: statistics from the own measurements go to the app over MQTT (`robosoft/ress/statistieken/kwartieren` and `/dagen`), so the app no longer needs VRM statistics |
| 59 | **Statistics on the Cerbo itself**: every 5 seconds the flow measures grid, solar, battery, EV charger and SoC and stores the energy flows per quarter (like VRM) in a monthly file on the Cerbo. The Statistics page uses these own measurements by default, also without internet or VRM token; VRM for periods without own measurements. **New column 7. Data**: source (Cerbo or VRM), *Look back to* (1 month to unlimited, default 1 year), *Maximum storage* (10 to 100 MB, default 25 MB; above that the oldest monthly file is deleted), the used, expected and free storage, and *Fetch history from VRM*. **Grid per quarter** (source VRM): quarters without a VRM value between the first and last completed quarter are drawn as 0, so no more gaps. **ESS**: the Dynamic ESS and Solar Bonus switches are in front of the name |
| 58 | **ESS**: smaller battery animation (300 px), text on the left no longer slides under the battery. **Authenticator code not again within 1 hour**: after a correct code the Cerbo remembers this for that browser and account; signing out and in again or unlocking within 1 hour of the last activity only asks for the PIN. Other device, other account or more than 1 hour idle = the code again. Also: actions in 5. Access (such as deleting a QR code) and logging in were *Refused* when the dashboard was opened via the Cerbo's https proxy (port 1881), Tailscale or another port; the Cerbo now looks at what the browser itself reports (Sec-Fetch-Site). **New column 6. APIs**: the electricity price source is configurable (URL template, date format, interval, key, fields, unit, "not yet available" detection; default EnergyZero, exactly the behaviour so far) with Test, Save and Default. The field *Price source URL* moves here from column 4. **Solar forecast** (Meteoserver, with own key): fetched every 1 to 6 hours, with the expected yield per hour from orientation, tilt, Wp and efficiency. Access module 1.2.2 needed on the Cerbo (1.2.2: login and admin actions also work via the Cerbo's https proxy, port 1881, and via Tailscale) |
| 56 | **Role User**: next to Administrator and Guest; a user views and operates, but cannot open Settings (menu item hidden, the Cerbo refuses the actions). **Request access**: link on the start screen (switch *Allow access requests* in 5. Access, default off) with name, PIN twice and a note; the request is shown at the top of the Accounts pop-up with Approve (Guest, User or Administrator) and Reject, also from the app. **App**: login over MQTT (`accounts/inloggen`) with PIN and, for administrators, the Authenticator code, change own PIN (`accounts/pincode`), account list with requests and roles. Access module 1.2.0 needed on the Cerbo |
| 55 | **Lock and Sign out**: at the bottom of the side menu, below Settings, the buttons *Lock* (blue) and *Sign out* (red, with *Are you sure?* Yes/No). Locked = only the PIN of the same user, without choosing an account; locked for more than 1 hour = first also the Authenticator code. In *5. Access* the choice *Lock automatically after* 5, 10, 15, 30 or 60 minutes or never; an invisible dashboard (computer locked, other tab, sleep) counts as no activity. Setting also on tab *0. Toegang*. Access module 1.1.0 needed on the Cerbo. RESS chart: label *Now HH:MM* lower, below the text at the top left |
| 54 | App link: the kWh per quarter in the schedule for the app is now the **expected energy** (past from the measured SoC, discharge from the live discharge plan or the planned SoC per quarter, reserve quarters 0, charging at full power to the target SoC, with the set efficiency) instead of the maximum inverter power × 15 min. The *Charge and discharge blocks* pop-up in the app therefore showed more kWh than the battery can hold. Analysis for the app: *Not yet published* instead of a STOPPED line with blanks |
| 53 | **Access**: login with accounts (Administrator or Guest, max 10) and PIN, Authenticator code for administrators, guests view only (checked on the Cerbo). New tab *0. Toegang* (main switch, default OFF) and column *5. Access* in Settings with the Accounts and Authenticator pop-ups. Only works with the access module on the Cerbo (folder `cerbo/`). Settings: always 4 columns in view, arrows at the top right with the columns out of view, also with arrow left/right. Account management for the app over MQTT (`robosoft/ress/accounts/*`). Battery analysis: *tomorrow: not yet published* instead of a red STOPPED line with blanks |
| 52 | Battery power on the status line in colour (red out of the battery, green into the battery), *Charging* green and *Discharging* red. Quarter-hour prices not yet released: fall back to hourly prices, retry every 15 min until 21:00, with a red notice below the chart in RESS. Keyboard: arrow left/right steps through the cycles (Energy management) and the periods (Statistics); 2x quickly left opens/closes the side menu (up/down to choose, Enter to open, Esc to close). Statistics: fixed order in legend and bars, *SoC* everywhere. Discharge plan always 5 lines; without a live plan the next planned discharge |
| 51 | The forecast next to the battery is now also shown when charging (when the target SoC of the charge block is reached) and when discharging (when the Min SoC is reached) |
| 50 | Menu: *ESS energiebeheer* is now **Energy management**, *Planning en tarieven* is **RESS**; arrow up/down steps through the pages. Energy management in two columns without empty space (left status, day schedule and the button *Recalculate Prices and Blocks Now* at the bottom; right controls and battery analysis). Day schedule: past quarters grey, the running or next quarter white; Trough, Peak and Margin on one line in the header. Discharge plan: at most 5 quarters from now, with the SoC at the start of each quarter (Quarter, SoC, Energy, Power, Price, equal columns). Latest notifications: 5, with *More ›* for a pop-up with the last 25. Min SoC estimate with date and time (DD-MM-YYYY HH:MM) and *Updated at* |
| 49 | New page *Statistics* (menu 2), as in the app: Today, Yesterday, Week or Month from the VRM statistics, with totals, energy per hour or day and the grid per quarter or day; next to *Now* the live grid power. Battery animation and battery status as in the app: charging fills the next bar and fades, discharging empties; *Charging* red, *Discharging* green, *Inactive* orange (was *Idle*). In standby only from 750 W into or out of the battery |
| 48 | ESS energy management: during standby, to the right of the battery, an estimate of when the Min SoC will be reached (*At this usage Min SoC 10% is reached at about 06:00*), recalculated every 5 minutes. Battery analysis text: *No discharge plan active (starts after the charge block)*. Default location is now Groningen (Grote Markt); save your own location in Settings > 3. Outdated explanations (*Merged from…*, old flow numbers) removed from the flows |
| 47 | Planning: if discharging with a charge block up to Max. SoC is not profitable, the charge block is shortened until it is (lower charge target, e.g. 88%; number of discharge quarters matched to the charged energy). Live discharge control from the end of the charge block, recalculated every 5 minutes; extra energy (solar) goes to *reserve quarters*. Trough-peak lines also when only charging |
| 46 | Chart *Planning en tarieven*: at the top left the *minimum required trough-peak difference*; per cycle two grey dotted lines from the cheapest charge quarter to the most expensive discharge quarter, with the trough-peak difference (green = enough for a cycle, red = too little) |
| 45 | ESS energy management: the SoC arc is replaced by the battery animation from the app (charging/discharging blink), with *SoC* and *Capacity* on the left. Buttons show the set duration. JK-BMS: *Health (SoH)*, Product ID and Serial number added, JK-BMS text in Overview and *All received values* removed. Charge block without discharging: cheapest contiguous period in the first 9 hours of the day (was: around the cheapest quarter, which was sometimes late in the evening) |
| 44 | Settings rearranged: units at the right inside the fields, *Grid setpoint* (read-only) next to charge/discharge max, VAT next to Energy tax, *Max charge quarters* to column 2. *Night consumption* and *Manual mode: duration* can be set. New: *Charge target without discharging* (default 50%). Without a discharge schedule there is still a charge every day, up to that target; then standby until the next charge session. Discharging with solar: the solar power is added to the planned battery power. *Max discharge quarters* 0 = no limit |
| 42–43 | A charge block every day, also when discharging is not profitable (to 50%); included in build 44 |
| 41 | App link: post-charge text in the status, night consumption and CVL in the settings for the app |
| 40 | Charging limited via the **DVCC max charge current** (the Cerbo ignores *MaxChargePower* when DVCC is on). Compact JK-BMS page for CAN bus |
| 39 | Charging hotfix; night consumption shows *-* while there is no measurement |
| 38 | Inverter limits, post-charging to the CVL with self-learning duration, night consumption measurement, full JK-BMS page |

## Contents

- [The dashboard at a glance](#the-dashboard-at-a-glance)
- [What you need](#what-you-need)
- [Data usage](#data-usage)
- [1. Energy management](#1-energy-management)
- [2. Statistics](#2-statistics)
- [3. RESS](#3-ress)
- [4. EV charger](#4-ev-charger)
- [5. JK-BMS](#5-jk-bms)
- [6. Settings](#6-settings)
- [7. Access](#7-access)
- [Behind the scenes: how RESS calculates](#behind-the-scenes-how-ress-calculates)
- [Safety and fail-safes](#safety-and-fail-safes)
- [Folders, tabs and importing](#folders-tabs-and-importing)

---

## The dashboard at a glance

The dashboard is at `https://<cerbo>:1881/dashboard` (the paths below follow that) and has a side menu with these pages:

| # | Menu item | Path | Purpose |
| --- | --- | --- | --- |
| 1 | Energy management | `/ess` | Live status of battery, inverters and grid; controls (DESS, solar bonus, manual modes); schedule (rolling); battery analysis |
| 2 | Statistics | `/statistieken` | Energy and grid per hour, day or quarter (Yesterday, Today, Tomorrow, Week, Month), with totals, the forecast and the live grid power; *History*: look back at any day with costs per part |
| 3 | RESS | `/tijdlijn` | Chart of the quarter-hour prices of two days with the planned charge, discharge and standby blocks |
| 4 | EV charger | `/laadpaal` | Status and control of the EV charger, timer, costs per quarter, charging proposal and smart charging |
| 5 | JK-BMS | `/jkbms` | All data of the JK BMS: cells, limits, alarms and history |
| 6 | Battery health | `/accugezondheid` | Health and capacity of the home battery, learning session, history |
| 7 | Settings | `/instellingen` | Nine columns: power and SoC, cycle margins and tariffs, location and VRM, battery and safety, access, APIs, data, refresh, external devices |

![Side menu](docs/readme/0-zijmenu.png)

At the bottom of the side menu:

- **Language**: Nederlands, English, Deutsch, Français or Español (tab 5.0). The choice applies immediately to all pages,
  including the texts the flows create themselves (such as the active mode).
- **Build line**: `Pre-release 1.0.0 · Build N · Release DD-MM-YYYY` and `RoboSoftNL 2026 ©`. The build number and date are updated
  automatically with every flow build by `tools/alle-flows.py`. The version name is in `tools/versie.txt`.

**Keyboard** (not in input fields, drop-downs and pop-ups):

| Key | Action |
| --- | --- |
| Arrow down / up | next / previous page in the menu |
| Arrow right / left | Energy management: next / previous cycle (today and tomorrow together); Statistics: next / previous period, also in History; Settings: scroll columns |
| 2x arrow left, hold the second press for half a second | open or close the side menu |
| 2x arrow right, hold the second press for half a second | lock the dashboard, like the button in the side menu (only with Access on and logged in) |
| In the *Logbook*: left / right, up / down, Esc | choose another type of line, move through the lines, close |
| Side menu open: up / down, Enter, Esc | choose page (blue border), open and close menu, close menu |

**Guide.** The question mark **?** at the right of the top bar (or the `?` key) opens the guide in a panel next to the page; Esc closes it.
It has four tabs: *This page* (click a part and it is framed on the screen), *How to* (step-by-step guides; *Walk me through it* goes
from page to page), *Messages* and *Keys*. The search box searches everything. In Settings every field has its own **?** with an
explanation, *Current*, *Default* and *Allowed*. On a narrow screen the panel fills the whole screen and the explanation of a part that is
pointed out appears at the bottom. The User role sees nothing about Settings.

![Guide next to the page](docs/readme/0b-handleiding.png)

A long page scrolls with PgUp/PgDn, the mouse or the scroll wheel. The cycles of today and tomorrow move together;
a day that cannot go further stays put and only moves again when the other day is on the same cycle.

The open page refreshes itself (every 5 or 15 seconds by default, adjustable in [6.7 Refresh](#67-refresh)). To keep the dashboard calm, a part is only sent to the
browser again when its content has changed, and otherwise once a minute.

---

## What you need

Without the first four rows the dashboard does not work. The rest is only needed for the part mentioned.

| Addition | Needed for | Where |
| --- | --- | --- |
| Victron GX (Cerbo GX) with **Venus OS Large** and Node-RED enabled | everything | Remote Console > Venus OS Large. Node-RED 3.0.2 or newer |
| Node-RED package **`@victronenergy/node-red-contrib-victron`** (1.7.29 or newer) | measuring and controlling inverters, battery and grid | included in Venus OS Large |
| Node-RED package **`@flowfuse/node-red-dashboard`** (1.39.0 or newer), also called Dashboard 2.0 | all screens | Node-RED > menu > *Manage palette* > *Install*, if it is not there yet. The old `node-red-dashboard` is something else |
| Internet connection | electricity prices from EnergyZero (no account needed) | works by itself |
| VRM site ID and token | selling schedule to VRM, statistics from VRM | Settings > 3, see [6.3](#63-location-and-vrm) |
| **MQTT** enabled on the GX | EV charger, JK-BMS, Battery health (chart of the inverters) and the app | GX: Settings > Services > MQTT |
| Meteoserver key (free) | solar forecast, expected solar and solar in the schedule | meteoserver.nl, then Settings > 6, see [6.5](#65-apis) |
| Victron EV Charging Station | EV charger and Smart charging | connected to the GX |
| JK-BMS over CAN bus or **dbus-serialbattery** (USB/serial) | JK-BMS and Battery health | see [5. JK-BMS](#5-jk-bms) |
| **Access module** (`ress-toegang.js` and `ress-toegang-qrcode.js`) | signing in with accounts, PIN and Authenticator | see [INSTALL.md](INSTALL.md#6-access-module-login-optional) |
| **Tailscale** on the GX (optional, not from Victron) | dashboard and app when you are away, without opening ports in your router | [TailscaleGX](https://github.com/kwindrem/TailscaleGX), install with [SetupHelper](https://github.com/kwindrem/SetupHelper), see [INSTALL.md](INSTALL.md#9-away-from-home-via-a-vpn-optional) |

The package `victron-vrm-api` is not needed: RESS gets the data from VRM itself.

## Data usage

Measured in the demo of build 68 with example data, without compression; your own installation may differ.

**Internet, always (even if nobody is watching): less than about 0.5 MB per day.**

| Service | How often | Usage |
| --- | --- | --- |
| Electricity prices (EnergyZero) | tomorrow from 13:00 every hour until they are in; today only if they are missing | 47 kB per day of prices, usually 0.05 to 0.15 MB per day |
| Solar forecast (Meteoserver) | every 2 hours, adjustable from 1 to 6 hours | estimated at most 0.25 MB per day |
| Selling schedule to VRM | every night and after a change | a few kB per day |
| Statistics from VRM | only with VRM as the source, or when fetching history from VRM | not measured |

What Venus OS itself sends to VRM is not part of RESS and is not included.

**Dashboard open: about 4 to 12 MB per hour per screen**, depending on the page. At home this uses your own network; on the road, over VPN or VRM, it also counts
as mobile data. Opening it for the first time costs about 6 MB extra, which the browser usually keeps. By default only the page you have
open gets new data; a hidden tab or a locked phone gets nothing. If you switch off *Only refresh the open page*, all pages are refreshed
and it is about 26 to 38 MB per hour. The pace and the expected daily total are in [6.7 Refresh](#67-refresh).

| Page | Default every | Per hour when that page is open |
| --- | --- | --- |
| EV charger | 5 s | 4 to 10 MB, up to about 15 MB with smart charging |
| Energy management | 5 s, battery analysis 15 s | 5 to 9 MB |
| RESS | 15 s | 6 to 9 MB |
| Battery health | 5 s | 3 to 7 MB |
| JK-BMS | 5 s | 3 MB |
| Statistics and Settings | 5 to 10 s | less than 1 MB |

**App open and connected to the Cerbo: about 1 to 5 MB per hour** of RESS data, depending on the page; with an app from before build 69 about 2 MB. Victron's own data comes on top of that.

---

## 1. Energy management

![Energy management](docs/readme/1-energiebeheer.png)

The start page, in two columns. On the left the box **Current Status and Battery** with the **Schedule (rolling)** below it
and the button **Recalculate Prices and Blocks Now** at the bottom; on the right **Controls and Switches** with the
**Battery Analysis and (Dis)charge Plan (live)** below.

### 1.1 Current status and battery

**Battery.** In the middle of the box is the same battery as in the app: 20 bars for the state of charge (`/Dc/Battery/Soc`
of the GX, 5% per bar), red up to 25%, orange up to 50%, green above. When charging (battery power above 50 W) the next bar
keeps filling from left to right; when discharging (below −50 W) the top bar empties. On the left are *SoC* (for example
*62.4%*) and *Capacity*, the content in kWh, for example *18.0 of 28.9 kWh*:

> content (kWh) = SoC / 100 × measured battery capacity

This only appears with a valid capacity measurement from the past 48 hours (see
[Effective battery capacity](#effective-battery-capacity)) and an entered battery capacity. Otherwise only the SoC is shown.

**Battery state** (header below the meter) and the animation, as in the app. The direction follows what RESS does; only
when RESS is in standby or DESS is on does the measured battery power `/Dc/Battery/Power` count:

| Situation | State | Colour | Animation |
| --- | --- | --- | --- |
| RESS charges (also manually), or the battery power is ≥ 750 W in standby / ≥ 5 W with DESS | Charging | green | the next bar is briefly empty, fills from left to right, stays full for a moment and fades (1.2 s) |
| RESS discharges (also manually), or the battery power is ≤ −750 W in standby / ≤ −5 W with DESS | Discharging | red | the top bar empties from right to left and stays empty for a moment (1.2 s) |
| in between | Inactive | orange | none |
| no value | Unknown | grey | none |

The 750 W limit in standby makes the battery only count as charging or discharging when household use or solar really
moves a lot of energy in or out.

On the right is the power in W (without sign), in colour in every state: **red** when power flows out of the battery, **green** when it flows into the battery (no colour below 5 W).

**Forecast next to the battery.** To the right of the battery, when RESS is in control, an estimate of when the target is reached, with
*Updated at 15:20* below:

| Mode | Target | Example |
| --- | --- | --- |
| Standby | Min SoC at that moment | *At this usage Min SoC 10% is reached at about 19-12-2026 06:00* |
| Discharging | Discharge minimum SoC | *At this discharge rate Min SoC 35% is reached at about 18-12-2026 16:20* |
| Charging | target SoC of the charge block; with manual charging the Maximum SoC when charging | *At this charge rate 94% is reached at about 19-12-2026 04:10* |

The flow takes the average battery power of the last 5 minutes:

> time to target = |SoC − target SoC| / 100 × battery capacity / average battery power

The battery capacity is the measured capacity of the past 48 hours, otherwise the set one. In another mode the measurement
starts again: after 1 minute there is a first estimate, then it is renewed every 5 minutes. With planned discharging RESS stops
at the end of the discharge quarters, so sometimes earlier than the estimated time.

**Solar expected.** Below that, separated by a line, the expected solar yield from the solar forecast (Settings > 6. APIs),
in orange: *Solar expected: today 4.8 kWh more · tomorrow 6.4 kWh*. *Today … more* is the sum of the remaining hours of today.

The box stays empty with DESS, during post-charging (then the target is a voltage), when the battery goes the wrong way or with
less than 50 W, when the target has already been reached or when the battery capacity has not been entered.

**Lines in the table:**

| Line | Content | Source |
| --- | --- | --- |
| Battery | voltage (V) · current (A) · temperature (°C) | `/Dc/Battery/Voltage`, `/Current`, `/Temperature` |
| Inverters | system state and power (*charging*, *supplying* or *idle* with W) | `/SystemState/State`, `/Dc/Vebus/Power` |
| Grid | sum of L1 + L2 + L3 in W with *import* or *export* (export in green) | `/Ac/Grid/L1..L3/Power` |
| Active Mode | a separate line per device, also when idle (from build 64): **Home battery** (*Charging*, *Discharging*, *Standby* or *Standby, charging/supplying … W* from 750 W) with the mode text below; **EV charger** (*Charging … W*, *Charging … W on solar*, *Planned 01:30 – 05:57*, *Waiting for car*, *No car connected*) with profile, SoC from-to, ready around and remaining kWh, and where the power comes from; **Solar yield** (*Supplying … W* from 50 W, *No yield*, *Unknown* with a measurement older than 2 minutes) with the split (house first, then car, then home battery, rest to the grid; calculated) and the forecast. Colour on the left: green charging, red discharging, yellow supplying, blue planned, grey idle. A device that is not present gets no line. The mode text is for example `LADEN [NACHT] (00:00-04:45) \| 6000W \| MinSoC: 10% \| accu max 6000W, net tot 13750W` or `NALADEN tot 57,00 V (12/60 min, nu 56,80 V)` (translated on screen); with DESS on, *VRM Dynamic ESS (Automatic)*. During standby it also shows when the next charging or discharging starts, for example *Next: charging at 02:30 (tomorrow)*. | tab 2.0 |
| Grid Setpoint and Min SoC | the setpoint and minimum SoC that now go to the GX (while charging the setpoint is at the connection limit, see [Charging and discharging via the inverter limits](#charging-and-discharging-via-the-inverter-limits)); with DESS *Managed by VRM DESS* | tab 2.0 |
| Sun Hours and Solar Bonus | sunrise – sunset (rounded to quarters) and whether the solar bonus is on | tab 1.0 |

Live values are only shown if they arrived in the last 2 minutes; otherwise "-" is shown.
If the system state is *VE.Bus error*, the Inverters line turns red.

The system state is translated: Off, Low power, VE.Bus error, Bulk charging, Absorption, Float, Storage, Equalize,
Passthru, Inverting, Assisting, Battery maintenance, External control (ESS), Discharging, Maintenance, Recharging, Scheduled charging.

### 1.2 Controls and switches

| Control | What happens |
| --- | --- |
| **Dynamic ESS** (switch) | *On* = VRM Dynamic ESS is in control (DESS Mode 1). *Off* = RESS controls with its own quarter-hour blocks (DESS Mode 0). See [Switching between DESS and RESS](#switching-between-dess-and-ress). |
| **Solar Bonus** (switch) | Uses the solar bonus formula for the selling price between sunrise and sunset. The selling schedule to VRM and the prices are recalculated immediately. |
| **Manual Charge** | Charges with the charge power of that moment (day or night), regardless of the schedule. |
| **Manual Discharge** | Discharges with the discharge power of that moment, down to the discharge minimum SoC. |
| **Manual standby** | Keeps the battery in standby (standby setpoint, standby MinSoC). |
| **Stop Manual** | Ends the manual mode. The schedule (or DESS) takes over again. |
| **+15 min Extend / −15 min Shorten** | Moves the end of the manual mode. The step is configurable (default 15 min). |

The buttons show the set duration, for example *Manual Charge (60 min)*; after a change in Settings within 15 seconds.
The button of the active mode turns **green**, the others **blue**. Without a manual mode *Stop Manual* is green.
The colours are updated every 5 seconds.

**Rules of the manual mode** (managed centrally in tab 1.0):

- The duration is *Manual mode: duration* from Settings > 4 (default **60 minutes**), always within the minimum and maximum duration (default 15 and 240 minutes).
- Extending is possible up to *now + maximum duration*. Shortening to 0 min ends the mode.
- If DESS was on at the start, DESS is switched off temporarily and **automatically back on** when the mode expires
  or is stopped. When you switch between charge, discharge and standby, the original DESS state is remembered.
- If you switch DESS on or off yourself, the manual mode ends without restoring DESS.
- **Manual charging stops for good** as soon as the SoC reaches the *Maximum SoC when charging* (if that is below 100%).
- **Manual discharging** stops (standby) at the *Discharge minimum SoC*, and also when the SoC is unknown, outdated or frozen.
- Every 15 seconds the flow checks whether the mode has expired.

### 1.3 Schedule (rolling)

All planned **cycles** from now to the last known price (today and, from about 13:00, tomorrow), also when a cycle runs past
midnight. A cycle is charging followed by discharging; a cycle without charging discharges energy that is already in the battery,
a cycle without discharging is *charge only*. At the top: until when prices are known, the SoC when planning and the time of calculation.

**Enough for the house (from build 69).** RESS always keeps enough in the battery for the house until the next charge and looks 48 hours ahead for that. For the hours after the last
known price it uses the average price of the same time of day over the past 7 days. Below the heading it then says *After that, provisionally: charging …*. As soon as the new
prices are in, RESS plans again. Discharging to the grid only happens on real prices.

| Column | Meaning |
| --- | --- |
| # | number of the cycle; the running or next one has a white bar, past ones are grey |
| Charge (blue) | from the first to the last charge quarter, e.g. *Tue 22-12 23:30 – Wed 23-12 05:30*, with the number of quarters (*with standby quarters* if there is no charging in between) |
| Discharge (green) | from the first to the last discharge quarter, with the number of quarters |
| Trough | average purchase price of the charge quarters |
| Peak | average net selling price of the discharge quarters |
| Margin | peak − trough (without charging: peak − the price of the energy in the battery) |
| SoC | SoC at the start → after charging → after discharging |

On a narrow screen (phone) one cycle is shown at a time, with the arrows (*Cycle 1 of 3*) or arrow left/right on the
keyboard to step through. There the charge and discharge quarters are listed as times (*Tue 23:30-00:00, Wed 01:15-02:30, …*):
past ones in grey, the running one in bold white.

Below the schedule, at the bottom of the box, is the button **Recalculate Prices and Blocks Now**. A pop-up shows that RESS is busy and then the result: how many prices there are and when
the next charging and discharging takes place, or why it failed. It closes by itself after 8 seconds.

When a manual mode is active, a bar appears at the top (blue for charging, green for discharging, orange for
standby) with the end time and the remaining minutes. Quarters of today that fall in that window get
**(adjusted)** after the time.

Without profitable cycles it says *No profitable cycles; the battery is in standby*.

### 1.4 Battery analysis and (dis)charge plan (live)

A control panel that is updated every 15 seconds.

| Line | Content | Colour |
| --- | --- | --- |
| SoC reading | *OK: 62.4%*; *Outdated* if no value arrived for 60 s; *Frozen at x%: discharging paused*; *Unknown* | green or red |
| Battery capacity | measured capacity, set capacity, last measurement (when charging or discharging) and how long ago | orange if the measured capacity is below 90% of the set one |
| Last charge block | SoC at the end of the last charge block versus the calculated SoC, with the deviation | orange at 3% or more too low |
| Fetching prices | per day *OK* with time and number of quarters (for example 96/96), *OK (hourly prices, next attempt hh:mm)*, *not yet published*, *fetched from 13:00*, or *ERROR* with attempt x/9 and the time of the next attempt, or *STOPPED* | red on an error |
| After discharging | the lower limit of the next cycle with discharging, for example *23% (3.9 kWh household use until 01:15, then charging)* (from build 63) | |

**(Dis)charge plan (live)** (from build 64; up to build 63 only the discharge plan). The header shows per cycle when it was calculated,
at which SoC, the discharge and where it stops, and how much energy is available and planned (with shortage or surplus). Below that the next
**5 quarters** with charging or discharging, from the running quarter: **Quarter**, **Mode** (charge blue, discharge orange, standby grey), **Price**,
**Power** and **SoC** (expected SoC at the start of the quarter). Discharging uses the live split (see [Live discharge control](#live-discharge-control)),
charging and the rest the rolling schedule. Every standby quarter in between has its own line.
*Show all quarters (n)* expands the whole list, *Show less* collapses it again. Without planned charging or discharging:
*No discharge plan active* with dashes.

**Latest notifications.** The five newest notifications from all flows; **More ›** opens a pop-up with the last 25
(newest first), as in the app (errors red, warnings orange), for example a
failed price fetch, a charge block that did not reach full or a failed VRM update. The same notification is not repeated
within 10 minutes; at most 50 notifications are kept.

---

## 2. Statistics

![Statistics](docs/readme/2-statistieken.png)

The same statistics as in the app. **Source** (choice in [7. Data](#66-data)): by default the **Cerbo's own
measurements**; with source VRM (or for a period without own measurements) the **VRM API** with the VRM site ID and token from
Settings > 3 (see [Location and VRM](#63-location-and-vrm)). The source used is shown at the bottom.
The period buttons and the date of *History* stay at the top when you scroll down (from build 77).

**Own measurements.** Every 5 seconds the flow (tab 3.0, group 3.1) reads the grid power (L1+L2+L3), the solar power,
the battery power (`/Dc/Battery/Power`), the EV charger and the SoC. Consumption is grid + solar − battery. The energy is
added up per quarter and split like VRM: solar first to consumption, then to the battery, the rest to the grid; battery discharge
first to consumption, the rest to the grid; grid import first to consumption, the rest to the battery. Every completed
quarter goes into the monthly file `/data/home/nodered/.node-red/ress-statistieken/YYYY-MM.json` (about 50 bytes per quarter,
about 140 kB per month). After a restart the files are read again; only the minutes Node-RED was not running are missing.

**Period.** At the top you choose *Yesterday*, *Today*, *Tomorrow*, *Week* (the last 7 days), *Month* (the last 30 days) or *History*, also with arrow left/right. *Tomorrow* is grey until the prices for tomorrow are known; click it to see when they come. At midnight the page moves on to the new day by itself; under *History* the chosen date stays.

![History](docs/readme/2b-history.png)

**History** (from build 64): look back at one day from the own measurements. ‹ › goes one day back or forward; the date opens a
calendar with the amount per day (green received, − paid, grey no data). At the top four totals: *Paid to the grid*, *Received from the grid*,
*Day cost* and *Benefit from solar and battery* (compared with everything from the grid). Below are expandable parts (*Expand all / Collapse all*; from build 74 all closed when you open the page),
each with a dark grey bar with the main figures: **Home battery** (charged and discharged, cost and revenue, wear, result, charts charge/discharge
and SoC, sessions), **Car** (from grid, solar and home battery, charging sessions with car and battery from-to from smart charging), **Household use** (per hour, night, highest
quarter, previous 7 days), **Solar** (where it went, forecast and achieved), **Grid** (per hour), **Electricity prices** (per quarter, with what the battery did)
and **Battery data and notifications** (lowest and highest cell voltage, temperature, time charging/discharging/standby, notifications of that day).

**Charging power during charging** (from build 75). Open a charging session under *Car* to see the measured power per 10 seconds, with the set charging current as a dashed line and continued charging after 100% in its own colour.
Point at or tap the chart for the values. RESS measures every 10 seconds and keeps that in memory first; every 15 minutes it is written in one go to `ress-statistieken/laden_YYYY-MM.jsonl`, so little is written.
If the power fails, you lose at most those 15 minutes. The files are kept as long as the other measurements (Settings > 7). Sessions from before build 75 show averages per quarter hour.
House and car share grid, solar and battery in proportion; solar is free, energy from the battery costs what charging it cost. Prices per quarter, cell voltage,
temperature and notifications are stored from build 64 (yearly file `ress-statistieken/dagen_YYYY.json`); older days show kWh only.

**Forecast** (Today and Tomorrow). Hatched bars are a forecast, solid bars are measured. With *Today* the
current hour (measured part plus the forecast for the rest of the hour) and the coming hours are hatched; with *Tomorrow* the whole day,
and then the totals and the grid (per hour, dotted) are forecasts too. The expected SoC is a dotted blue line that starts at
the current SoC. The flow calculates per quarter from now to the end of tomorrow:

| Part | Forecast |
| --- | --- |
| Solar | from the solar forecast (Settings > 6. APIs) |
| Consumption | average of the same quarter over the past 7 days (own measurements, without EV charger) |
| Battery charging | in a planned charge block: charge setpoint + solar − consumption, up to the target SoC of the block |
| Battery discharging | in a planned discharge quarter: what is above the *Discharge minimum SoC*, spread over the remaining discharge quarters |
| Standby | solar − consumption (+ standby setpoint) into or out of the battery, between the *Standby minimum SoC* and 100% |
| EV charger (from build 74) | a started schedule (Start/stop, Stop or Smart charging): what the car is still going to charge, with the expected cost in the *EV charger* tile. With Stop without *Car and target* RESS calculates until the stop time; if the car is full earlier, it will be less |

The capacity is the measured capacity (if recent) or the set one. If tomorrow's schedule is not known yet (prices
usually after 13:00), Tomorrow only calculates with standby, and the bottom of the page says so. If the prices are in but the price difference is too small for a cycle, it says that too.

**Totals** over the chosen period, in two groups: *Grid import* (red) and *Feed-in* (green), and next to them *Consumption*,
*Battery charged*, *Battery discharged*, *EV charger* and *Solar*.

**Amounts** (from build 73, with the Cerbo's own measurements). Below the kWh, every tile shows what it cost or earned, and below that the weighted average price per kWh. There are two groups:

| Group | Tile | What the amount means |
| --- | --- | --- |
| **Actually paid and received** | Grid import | what you paid to the grid: every quarter at the purchase price of that quarter |
| | Feed-in | what you received from the grid, at the sale price. The balance of these two is at the top right |
| **Split across your system** | Consumption | what the house cost: power from the grid at the purchase price, from the battery at the average charging price, solar free |
| | Battery charged | what charging from the grid cost; solar is free |
| | Battery discharged | the value: sold to the grid, or purchase avoided. Without deducting charging costs and wear |
| | EV charger | what the car cost, in the same way as the house |
| | Solar | the value: purchase avoided plus sales. Solar that went to the battery only counts when it is discharged |

The second group is a calculation and overlaps with the first: do not add those amounts to the grid. The rules are the same as in *History*. Fixed costs are not included.
If no prices were stored for a day, the page says how many days the amount covers. RESS fetches prices of days before build 64 once and converts them with your current formulas. With source VRM you only see kWh. With *Tomorrow* the amounts are a forecast.

**Energy per hour** (Yesterday, Today) or **per day** (Week, Month): per period bars side by side in the order of the legend:
consumption (purple), battery charging (red), battery discharging (green), EV charger (yellow) and solar (orange), with the battery's state of charge as a blue
line on the right axis (0–100%). With Week and Month the energy is the daily total and the SoC the daily average. With Today
the current hour is marked *Now*.

From build 78 the legend also shows the total of each type, equal to the tiles. For the battery it shows the level at that moment (Today), the level at the end of the day (Yesterday and Tomorrow) or the average (Week and Month). For *Tomorrow* everything is hatched, because it is a forecast; a dash means that RESS does not know it yet.

**Grid per quarter** (Yesterday, Today) or **per day** (Week, Month): the net grid energy as a line, red above 0
(import) and green below 0 (export); the colour changes exactly at the zero line. Next to the legend are the total
import and export. With Today, next to *Now*, the **live grid power** of the GX (L1+L2+L3), refreshed every 5 seconds:
red for import, green for export.

| Quantity | Calculation (VRM codes: P = solar, G = grid, B = battery; c = to consumers, b = to battery, g = to grid) |
| --- | --- |
| Consumption | Gc + Pc + Bc, minus the EV charger (so a charging session is not counted twice) |
| Solar | Pc + Pb + Pg |
| Battery charging / discharging | Gb + Pb / Bc + Bg |
| Grid import / export | Gc + Gb / Pg + Bg |
| EV charger | `evE` from `live_feed_kwh` |
| Battery (SoC) | `bs` (average per period) |

Data is only fetched while the page is open: when opening, when choosing a period and then every 5
minutes. An answer less than 4 minutes old comes from memory. VRM processes measurements with some delay, so
the last hour may still be missing. If fetching fails, the last known data stays with a notice.
VRM leaves out quarters in which nothing went to or from the grid; in *Grid per quarter* they count as 0.

---

**To the app.** Tab 6.0 sends the own measurements from 3.0 to the app every minute (retained), so the app needs no VRM statistics at home or via VPN:

| Topic | Direction | Content |
| --- | --- | --- |
| `robosoft/ress/statistieken/kwartieren` | to the app (retained) | yesterday and today per quarter, including the running quarter; Wh split like VRM |
| `robosoft/ress/statistieken/dagen` | to the app (retained) | the last 30 days up to yesterday, per day, at every new quarter |
| `robosoft/ress/statistieken/kosten` | to the app (retained) | the amounts for Yesterday, Today, Tomorrow, Week and Month, as on the page (from build 73) |

## 3. RESS

![RESS](docs/readme/3-ress.png)

One large chart over **two days**: today and tomorrow. After midnight the previous day stays on the left until the
prices of the new day are in; then the chart moves on by a day.

**At the top:**

- Legend: Charge (blue), Discharge (green), Standby (orange), Purchase (solid blue line),
  Sale (dotted green line), SoC (solid line, the measured SoC in the elapsed time, from build 64),
  Expected SoC (dotted line from now) and Now (red line with the current time). A charging quarter is half yellow when the battery is also charging with solar (measured or expected, from build 67). Above the chart brackets per cycle (*Cycle 1*, *Cycle 2*, …).
- On the right: *Planning made HH:MM · checked HH:MM*. "Made" is the last moment the block layout really
  changed, "checked" the last moment it was recalculated. If that was not today, the date is added.
- Per day: date, **Trough** (lowest purchase price), **Peak** (highest selling price) and the number of cycles.

**The chart:**

- Two price lines per quarter: the **purchase price** (what you pay) and the **selling price** (what you get back), both all-in
  according to the tariff formulas from Settings > 2. The selling line jumps up during sun hours when the solar bonus is on.
- Labels at the lowest purchase price and the highest selling price per day (bold), and every 3 hours the purchase price. Labels never overlap.
- Purple line = midnight, red line = now. A red dotted line marks €0.00 when there are negative prices.
- Top left: **Minimum required trough-peak difference**, the difference between selling and purchase price needed for a cycle:

  > minimum difference = (trough + minimum cycle difference + battery wear cost) / efficiency − trough

- **Trough-peak per cycle:** for each cycle (charge and discharge session) of both days two grey dotted lines, from the
  cheapest purchase quarter in the charge block to the most expensive selling quarter in the discharge block: the lower one at the height
  of the trough, the upper one at the height of the peak. Below the upper line is the difference (peak − trough), **green** if
  it is at least the minimum required difference, otherwise **red**. Note: the schedule is stricter, using the most expensive
  quarter of the charge block (see [Planning](#rolling-schedule-from-build-61)).
- The y-axis scales automatically to the prices of both days.

**The block bar** below the chart shows per quarter what the schedule does: blue = charge, green = discharge,
From build 75 a **pink** strip at the bottom of the bar shows when the car charges: planned (hatched) and already charged (solid).
orange = standby, dark grey = no price yet. An active manual mode overrides the quarters in the bar
from now to the end of that mode.

**Quarter detail.** Hover over a quarter (or tap it) for the details:

```
16-12 18:15-18:30 | Discharge (82%) | Purchase: €0.3120 | Sale: €0.3260
```

When charging the SoC target (the maximum SoC) is shown, when discharging the expected SoC after that quarter, in standby the standby MinSoC.

**Hourly prices.** If the quarter-hour prices of a day have not been released yet, a red notice appears below *Quarter detail*,
for example *19-12-2026: still hourly prices, the quarter-hour prices have not been released yet. Last attempt 18-12-2026
17:04, next 17:19.* (see [Fetching prices](#fetching-prices)). The line in the chart is then a staircase per hour.

**Recalculate Prices and Blocks Now.** Fetches the prices of today and tomorrow again immediately and recalculates the blocks
(same button as on the start page).

Summer and winter time days are handled correctly: the chart follows the real number of quarters (92, 96 or 100).
If tomorrow's prices are still missing after 13:00, the reason and the next attempt are shown below the chart (or in the empty half).

---

### Sequence: planned and actual (from build 80)

![Sequence](docs/readme/3b-verloop.png)

The **Sequence** button is below the coloured bar. Use the arrows to go back a day.

- **At the top** are charged, discharged, solar and consumption: what really happened and what was planned. The white mark is the plan. Below it is the difference in percent, also over 7 days.
- **The list** shows planned and actual for each quarter. Quarters that went well share one line; click it to see them. The buttons above let you choose Charge, Discharge, Standby or Deviations only.
- **Red** is less than half of the planned energy, without a known reason. **Orange** is more than 20% off the plan. Small differences, up to 0.3 kWh, do not count.
- **Known reasons** are for example: charge target reached, energy kept for the home, manual mode, learning session, Dynamic ESS on, or a battery that allows less. They do not give a warning.
- **Solar panels**: the measured efficiency over the last 14 usable days, and over the same period a year earlier. This figure is separate from *Adjust automatically*, so a slow decline shows up too. It needs at least 5 usable days.
- The plan is stored from build 80 onwards. For earlier days you only see the measurement.

**Warning.** Within a minute after each quarter, RESS checks whether the energy really went into or out of the battery. A pop-up appears on every page for:

- 2 red quarters in a row (a standby quarter in between does not count);
- 3 red quarters within 3 hours;
- more than a quarter and at least 1 kWh too little within 3 hours.

![Warning](docs/readme/3c-waarschuwing.png)

*Got it* closes the pop-up in this browser. If another quarter fails after that, it comes back. Until it is solved, the **Sequence** button shows a red exclamation mark.

**Out of step.** If solar, consumption, charging or discharging deviates in the same direction on 5 of the last 7 days (more than 20% and 2 kWh), this is shown in Sequence and once under *Latest notifications*. RESS does not adjust anything itself.

## 4. EV charger

![EV charger](docs/readme/4-laadpaal.png)

Control of the Victron EV Charging Station over MQTT on the Cerbo, with a timer that runs on the Cerbo itself.
Dashboard and RESS app use **the same timer** (topic `robosoft/evtimer/*`), so the phone does not have to be on.
Since build 73 that timer is part of RESS itself (tab 7.0, group *Laadtimer*). If the old tab *Victron custom laadplanner* is still there, delete it and click **Deploy**; until then RESS does not control the charger twice.

### 4.1 Status

Mode of the EV charger (Manual, Auto or Scheduled) and six values:

| Value | Source |
| --- | --- |
| Status | Disconnected, Connected, **Charging** (green), Charged, Waiting for sun, Waiting for start, Low SoC, or an error (ground fault, residual current, overheating, …) |
| Power | `Ac/Power` (W) |
| Current | set charge current `SetCurrent` (A) |
| Session | energy charged in this session (kWh) |
| Charging time | duration of the session (h:mm) |
| Timer | *start in 4:26 h*, *stop in 1:15 h* or *waiting for car* (orange) |

### 4.2 Controls

- **Start / Stop.** Without a schedule: *Start charging* and *Stop charging* (stopping asks for confirmation). With a schedule:
  *Start timer* activates the schedule; *Stop timer* switches it off again (the schedule stays until you leave the page). When the car charges according to
  the schedule, the right button becomes *Stop charging*. Start/stop only works in the charger's Manual mode.
- **Charge current.** 6 A up to the charger's maximum current, in steps of 1 A. The new value goes to the charger after a 0.7 s pause.
- **Timer mode:**

  | Mode | Meaning |
  | --- | --- |
  | Off | no schedule |
  | Start/stop | charge from start time to stop time |
  | Stop | charge now, stop at the stop time |
  | Smart charging | Node-RED plans and controls the car alongside the home battery (from build 64, see 4.4) |
  | 🗑 | clear the schedule (with confirmation), also on the Cerbo |

  The mode cannot be changed while the timer is activated or running.
- **Saved at Start timer** (from build 71). What you choose under *Timer mode*, the times and *Smart charging* is at first only a proposal on the screen: RESS calculates the costs and the expected SoC but stores nothing.
  Only *Start timer* saves everything. If you change pages or refresh before that, everything returns to the default: *Off*, 10 A, charge to 100%, ready at 07:00 and an empty battery level at the start. Car profiles are kept.
  If you click *Start timer* right after a change, RESS calculates first and then starts with the new values (from build 72). If it does not fit, you first choose what should happen.
  Once the timer is running, changes go to the Cerbo immediately.
- **Cerbo ✓ / Saved HH:MM.** Green when the charge timer on the Cerbo answered in the last 90 seconds and confirmed the last
  change. Red *Unreachable* when the charge timer does not answer. Without confirmation within 30 s a notice follows.
- **⚡ Charging proposal.** Choose a charging duration (per quarter, up to 12 hours) and get two proposals from the RESS quarter-hour prices
  of the next 24 hours:
  - *Cheapest* (or *Cheapest at night* when the start is between 21:00 and 07:00): the contiguous window with the lowest average purchase price;
  - *As soon as possible*: the first full quarter from now.

  If the two are within half an hour of each other, only one remains. *Save* turns the proposal into the schedule (mode Start/stop).

### 4.3 Timer and costs

- **Start and Stop** with −/+ in steps of a quarter. A start time in the past moves to the next quarter.
  If starting succeeds later (car not yet connected, or the charger does not respond), **the stop time moves along**, so
  the charging duration stays the same. Shortening to before now during a running session asks for confirmation first.
- **Summary:** charging duration · approx. kWh / costs, and the average, lowest and highest price.
- **Bar chart** per quarter: height = price; colour **green** (cheapest third), **orange** (middle third) or
  **red** (most expensive third) of the price spread within the session. While charging, past quarters are orange,
  the rest grey, with a red now line.
- **Per quarter:** table with time, price per kWh and costs per quarter, with the total.
- **Tip:** if starting an hour later costs at least €0.05 less, this is shown with the amount.

**Calculations:**

> power (kW) = charge current (A) × 230 V × 3 phases / 1000
>
> energy per quarter (kWh) = power / 4  (at 16 A: 11 kW, 2.76 kWh per quarter)
>
> costs per quarter = energy in that (part) quarter × purchase price of that quarter

The price is the **purchase price per quarter** from the RESS price table (all-in, see Settings > 2). While charging:

> so far = measured session energy × time-weighted average price of the past quarters
>
> still to go = estimated energy of the remaining (part) quarters × their price

**Notifications:** car not connected (the timer starts as soon as the car is there, checked every 5 minutes); starting or stopping
failed (retried every 5 minutes); starting succeeded later (stop time moved); starting did not succeed before the
stop time; the Cerbo did not confirm the last change.

**Do not discharge the battery into the car.** When the car charges (more than 500 W) while RESS is in standby, the control keeps the
home battery still, so the power for the car comes from the grid and not from the home battery; see *Home battery while charging* in 4.4.

### 4.4 Smart charging

Fourth timer mode **Smart charging** (from build 64): Node-RED plans the car alongside the home battery and controls the charger itself; the charge timer is then off.

What the page shows depends on the timer mode, just like in the app (from build 73):

| Timer mode | What you see |
| --- | --- |
| Off and Stop | no block for the car |
| Start/stop, not started yet | *Car and target*: car, battery at start and charge to. The stop time and the charging proposal follow from these. Only if you have already entered a car |
| Smart charging, not started yet | *Smart charging* with all the boxes below, followed by the plan |
| Smart charging, session running | one line with car, target and end time. These are fixed; first click *Stop timer* to change them. The choice *If the home battery also charges* remains available |

![Smart charging](docs/readme/4b-slim-laden.png)

The boxes:

| Box | Function |
| --- | --- |
| Car | choose a car profile; *Name and details* (name, usable capacity in kWh, expected loss in %) and *New car*. The loss is learned after every session (question *Was that target reached?*) |
| Battery at start | the car's SoC when plugging in; fill in again at every start. With an OBD2 dongle RESS fills it in (see below) |
| Charge to | target SoC, at least start + 25%; from 75% at the start fixed at 100% |
| Ready at | end time; the schedule aims for half an hour earlier |
| If the home battery also charges | **10 A** alongside the home battery (the home battery keeps its cheapest quarters, the car charges alongside at 10 A, before and after at 16 A) or **16 A, car first** (16 A everywhere; the home battery gets what is left on the connection) |

**Battery level from the car (optional, from build 78).** With an OBD2 dongle in the car and an ESP32 near the driveway as a reader, RESS knows how full the car is.

- Create a *Reader key* in *Settings* > 9 and put it in the ESP32. Then link the dongle under *Name and details* of the car, and choose the car type.
- When the car comes home, RESS fills in *Battery at start* and shows when it was measured. You can always change it yourself. A measurement stays valid for 12 hours; you set this in *Settings* > 9.
- While charging, RESS follows the measured battery level and stops at the measured target. It also adjusts the charging loss with it. You can switch off both per car.
- Click the line with the battery level for all data from the car, such as battery health, cell voltage, odometer and fault codes. Only an Administrator sees the chassis number (VIN); it never appears in the logbook, a backup or the app.
- A measurement never starts charging by itself. Without a dongle or reader, Smart charging works as it always has.

**Planning.** Quarters up to *Ready at* (at least 24 hours ahead; if tomorrow's prices are missing, provisionally with today's). Per quarter the current
that fits within the connection limit next to the home battery and the house; solar counts as free (70% of the expected solar, from 6 A). From build 76, charging starts at the
best moment and continues without a break until the target. In the most expensive quarters the car charges at 6 A, the lowest current. Charging only pauses when there is no 6 A left on the connection. The home battery planner (2.0) keeps the planned car quarters free on the connection.

**Summary**: needed for the car (with loss), charging quarters, car ready or car reaches, solar into the car, home battery from-to, costs. Below that the chart
up to *Ready at* (height = purchase price) and the charging periods. **Proposal to use the home battery**: if charging the car from the home battery in expensive quarters saves at least
€0.25 and enough remains for the house, with *Use it* / *Not now*. **Too little time**: *Start charging* opens a pop-up with *16 A, car first*,
*Later end time* (a choice only adjusts the input) and *Start anyway, up to x%*.

**Execution** (every 5 s): Mode 0 (manual), charge current and start/stop per quarter, with at most one write per 30 s; the charged kWh are measured.
The session stops when the car is done or 30 minutes after *Ready at*. If the grid connection gets too tight, the charging current goes down temporarily, to 6 A at the lowest.

**When is the car done?** (from build 75, in every timer mode)

- The car has drawn almost no power for 5 minutes, after it has really been charging. The charger's status *Charged* is not enough: it sometimes appeared before charging had even started.
- Or the calculated kWh are in. If *Charge to* is 100%, the car keeps charging at 6 A (from build 76) to balance its cells, until it stops by itself or until *Keep charging car after 100%* is over (Settings > 4, 60 minutes by default).
- When charging is done, the *Timer mode* goes back to *Off* by itself (from build 76). If you click *Stop timer* yourself, your choice stays until you open another page.
- If you did not enter *Battery at start* with *Start/stop* or *Stop*, charging stops at the stop time.
- If the car does not start, RESS tries three more times. If that fails, a message asks you to unlock and lock the car again, or to plug it in again.

**Charging current temporarily lower.** If your home exceeds the connection limit, the car takes a step back: after 60 seconds for a small excess, after 10 seconds for more than 1500 W. Once there has been room for 5 minutes, 1 A is added every minute.
The page shows why the charging current is lower and by when it goes up again at the latest.

Completed sessions go to History. Profiles, choices and a running session are kept in the settings file and survive a restart.

**Home battery while charging** (2.0, RESS only): when the car charges (more than 500 W) and the home battery is in standby, the grid setpoint goes to the
connection limit and the DVCC max charge current to 0 A, so the battery does not discharge into the car and does not charge from the grid either. If solar exports more than 250 W
for 1 minute, normal standby (the solar goes to the battery); back when the battery discharges 250 W or more for 1 minute (at least 5 minutes between switches). If the
home battery is used for the car, standby with the inverter limited to the planned car power. When discharging, the inverter is limited to the planned
discharge power; without a known inverter ceiling the setpoint goes up by the charger power. Without a known DVCC ceiling the old rule stays:
raise the setpoint by the charger power.

---

## 5. JK-BMS

![JK-BMS](docs/readme/5-jk-bms.png)

All data of the JK BMS, in the style of the JK app (black cards, green values). The data comes from the
battery service on the Cerbo (`N/<portal>/battery/<instance>/…`). The page picks the battery with "JK" in its name, otherwise the
battery with individual cell voltages, otherwise the first. **Only what the BMS reports is shown**; missing values
are left out (including whole lines). A battery that sent nothing for 10 minutes no longer counts.

How much you see depends on the connection:

- **CAN bus** (BMS-Can, as in the screenshot): the BMS passes on the summary Victron knows over CAN: voltage,
  current, SoC, SoH, capacity, CCL/CVL/DCL, highest and lowest cell (as *module::cell*, for example `00::08`), temperatures,
  alarms and modules. **Individual cell voltages, MOS temperature, charge cycles and balancing information are not included.**
- **USB/serial** (dbus-serialbattery): also all cell voltages, balancing per cell, MOS temperature, charge cycles
  and more history.

With CAN bus the page is compact: cards that stay empty over CAN (Real-time, Cell Voltages) are not shown.

| Card | Content |
| --- | --- |
| Overview | SoC ring with remaining Ah *of* nominal Ah; voltage, current, power, status (charge mode such as Bulk/Absorption/Float, otherwise *Charging*, *Discharging* or *Idle* based on the current, ±0.5 A), remaining time (∞ when charging), remaining capacity and voltage difference; with serial also the number of cells and the pills *Charge*, *Discharge*, *Balance* ON/OFF |
| Cells and limits | highest and lowest cell with pack and cell (for example *pack 1, cell 9*; lowest in red), voltage difference, highest/lowest temperature, charge limit (CCL/CVL), discharge limit (DCL), health (SoH) and active alarms (*none* if all is OK) |
| Real-time | serial only: Bat. Power, Capacity, Remain. Cap., Volt.-Diff, MOS Temp., Battery T1–T4, Cell AVG, Cycle Count, Total Ah Drawn, Heater, Volt. and Current |
| Cell Voltages | serial only: all cell voltages (up to 32). Red = lowest cell, grey = highest cell, ⇄ = cell is being balanced |
| Charge control | charge voltage (CVL), *battery full at* (the CVL during the last bulk/absorption), charge current (CCL), discharge current (DCL), undervoltage; with serial also charge mode, what limits charging/discharging and last fully charged |
| Device and status | product, product ID, serial number, firmware, (hardware), connection, nominal capacity, instance, connected, modules online/offline and modules blocking charge/discharge; with serial also charge/discharge/balance allowed, balancing now and heating |
| Alarms | next to History; a tile per alarm the BMS knows, with *OK*, *Warning* (orange) or *Alarm* (red). Over CAN: low voltage, high charge and discharge current, cell imbalance, high and low charge temperature, high and low temperature, high cell voltage and internal error |
| History | energy charged and discharged (kWh), highest/lowest cell temperature, measured health (SoH); with serial also charge cycles, discharges, total discharged (Ah), under- and overvoltage alarms and min./max. voltages |

**Calculations:** voltage difference = highest − lowest cell (if the BMS does not report it); cell average = sum of the
cell voltages / number of cells; power = voltage × current (if the BMS does not report it); remaining capacity =
nominal capacity − consumed Ah (if the BMS does not report it).

The *battery full at* voltage (CVL) and the battery voltage also go to the control in tab 2.0: they drive
[post-charging to the CVL](#post-charging-to-the-cvl) and the calculated field *Battery full at* in Settings > 4.

The page requests all values from the Cerbo at the start and every hour after that (keepalive); in between only
changes come in. The page refreshes every 5 seconds.

### 5.1 Battery health

![Battery health](docs/readme/5b-accugezondheid.png)

A page of its own in the menu (`/accugezondheid`, tab 9.0). At the top five figures: **Health**, **Capacity** and **At full power** from the latest
learning session, **Total efficiency** (including the inverters) and **Internal resistance** from the continuous measurement per month. On a PC everything fits on one screen.
Everyone may look; only an administrator can start or stop a learning session and apply values.

**Learning session.** One full cycle, *first full, then empty and full again*, measures how many Ah really fit in the battery. The first approved
measurement is 100% healthy; later sessions are compared with it.

| Choice | How it works |
| --- | --- |
| Fastest (default) | all steps right after each other, with only the mandatory rest of 30 minutes. The shortest time without a reserve counts first, then the lowest price |
| Cheapest | the cheapest hours: at most 12 hours of waiting after full, at most 4 hours after empty |
| Start now | begins immediately |

1. **Power**: discharging at the *Test power* (by default *Discharge day max*, later that of the first measurement), charging at the maximum of that moment (*Charge day max* or *Charge night max*, within the connection limit).
2. *Full* is the charge voltage (CVL) of the JK-BMS. *Empty* is the lowest cell at 3.00 V (adjustable), or earlier if the BMS reduces the power to almost zero.
3. **No reserve** (red): the time in which the SoC is below *Standby minimum SoC*. If the grid fails then, there is almost no power. The times are shown beforehand with every choice.
4. If tomorrow's prices are missing, RESS calculates provisionally with today's and chooses again as soon as they are in.
5. If the charged and discharged Ah differ by more than 3%, the measurement is rejected. With a different test power or a different value for empty at lowest cell, a measurement cannot be compared.

The session only starts if Dynamic ESS is off, no manual mode is active, the JK-BMS provides fresh data without an alarm, the cells are at least 10 °C
and no car is scheduled in those hours. It stops by itself, and the normal schedule continues at once, on an alarm, cells that are too cold, no
data from the JK-BMS, Dynamic ESS switched on or a manual mode (for the last one the dashboard first asks whether the session may be stopped). The
session survives a short restart of Node-RED.

**Chart.** Power, current and voltage below each other, measured by the inverters (vebus via MQTT, averaged per minute); dotted is expected. Click a test in the
history for its chart. The *Efficiency* table compares the grid side and the battery side of the inverters with the JK-BMS.

**Result.** RESS changes nothing by itself: *Apply* puts the measured efficiency or the measured capacity in Settings > 4.

**Continuous measurement** controls nothing: per month RESS adds up the energy in and out of the battery (efficiency) and derives the internal resistance from current steps.
The data is written alternately to `ess_accu_gezondheid_a.json` and `ess_accu_gezondheid_b.json` next to the settings file, so there is always one good file after a power cut.
**Buttons locked (from build 69).** While the learning session is running, all other buttons on all pages are grey. Clicking one shows what the battery is doing, when the test will be finished and a button
to the learning session. Looking around, the manual and stopping the learning session work as usual. Commands from the app are refused too, with the reason. If the car is charging, or a charging session is planned in those hours, the learning session does not start.

**Inverter efficiency** (from build 77, *Per month* button). For each month you see how much is left when **charging** (from grid to battery), when **discharging** (from battery to house or grid) and **combined**, also per power level. With ‹ › you go
back up to 12 months. RESS keeps adding this up from the power reported by the inverters and from the current and voltage of the JK-BMS. A line appears from 5 kWh in that direction, so the first days show a dash.
With meters that are each just 2% off, charging or discharging can already be a few percentage points out. If the JK-BMS measures the current too high or too low, charging and discharging shift in opposite directions; *combined* is still correct. RESS
does not show an impossible result (above 100% or below 50%) and asks you to check the current measurement of the JK-BMS. These figures control nothing.

The measurements per minute of the last 10 learning sessions are in `ess_accu_leersessie_<number>.json`.

---

## 6. Settings

![Settings](docs/readme/6-instellingen.png)

![Settings, columns 5 to 8](docs/readme/6b-instellingen.png)

Nine columns, four of which are always in view. At the top right of the menu bar are two arrows with the
columns that are out of view in between (click one to bring it into view); arrow left/right on the keyboard also scrolls.
On a narrow screen the columns are stacked and there are no arrows. Column 5 (Access) is described in [7. Access](#7-access), column 6 in [6.5 APIs](#65-apis), column 7 in [6.6 Data](#66-data), column 8 in [6.7 Refresh](#67-refresh), column 9 in [6.8 External devices](#68-external-devices). When opening, *Loading settings…* appears briefly until all fields are filled.

**Sections** (from build 78). Each column consists of sections, such as *SoC and times* and *Power levels*. They are closed when you log in; click a heading to open it. Several can be open at once, and they stay that way when you go to another page.
The heading shows whether something is *not saved*, whether you still have to fill something in, or with an exclamation mark that something needs attention.

Every form has **Save** and **Cancel**. On Save **all fields are checked first**; if there is one error,
**nothing** is saved and a notice with all errors appears. Saved values take effect immediately
(the blocks are recalculated) and are kept in `/data/home/nodered/.node-red/ess_dashboard_instellingen.json`,
so they survive a restart.

### 6.1 Inverter power and SoC

**Quick setup** (from build 70) at the top of the column: choose your inverter type, the number, the main fuse, the fuses before and after the inverters and the battery. RESS reads the type and number from the Cerbo if possible (MQTT on) and
calculates the grid limit (80% of the main fuse) and the four power values. You see the proposal, with warnings, before you click *Save*. You can still change every field yourself afterwards. Inverters up to 10 kW each.

| Field | Default | Limits | Meaning |
| --- | --- | --- | --- |
| DESS minimum SoC (%) | 10 | 5–100 | MinSoC sent to the GX as soon as DESS is switched on |
| Charge minimum SoC (%) | 10 | 5–100 | MinSoC during a charge block |
| Discharge minimum SoC (%) | 35 | 5–100 | discharging goes down to here; lower limit of the discharge schedule |
| Standby minimum SoC (%) | 10 | 5–100 | MinSoC in standby |
| Standby grid setpoint (W) | −50 | ± max standby setpoint | setpoint in standby (slightly negative = take nothing from the grid) |
| Day mode (HH:MM) | 06:00 | valid time | from here the day powers apply |
| Night mode (HH:MM) | 21:00 | valid time, not equal to day mode | from here the night powers apply |
| Charge day max (inverter, W) | 13500 | 0 … connection limit | battery charge power during the day |
| Discharge day max (inverter, W) | −13500 | −connection limit … 0 | discharge power during the day (negative) |
| Charge night max (inverter, W) | 6000 | 0 … connection limit | battery charge power at night |
| Discharge night max (inverter, W) | −6000 | −connection limit … 0 | discharge power at night (negative) |

The four powers are **maximum inverter powers** (up to build 37 they were grid setpoints). They may not exceed
the grid connection limit. Next to each one is the **Grid setpoint** RESS then uses
(read-only): when charging the connection limit, when discharging the discharge max (with solar the solar power is added, see
[Discharging with solar](#discharging-with-solar)). In standby the standby grid setpoint applies.

The units are at the right inside the fields. How they are used: see
[Charging and discharging via the inverter limits](#charging-and-discharging-via-the-inverter-limits).

**Charging the EV at night**

| Field | Type | Calculation / meaning |
| --- | --- | --- |
| Grid connection limit in (kW) | input, default 13.75 | 1–100 kW; the capacity of your grid connection. Also the grid setpoint while charging |
| Grid connection limit (A) | calculated | kW × 1000 / (230 V × 3 phases), per phase. 13.75 kW = 19.93 A |
| Night consumption (kW/hour) | input, 0–50 | average household use of the past night, measured again every day at the start of day mode (see [Night consumption](#night-consumption)). Can be edited; empty = do not change. Before the first full night the field is empty and does not count |
| Adjust night consumption automatically | switch, on by default | from build 75. On: RESS fills in the night consumption itself every morning. Off: your value stays and below it you see what was measured |
| Charger max (kW) | calculated | connection limit − charge night max − night consumption: what is left for the car at night when the battery charges at full power. Red below 4.14 kW (less than 6 A per phase, the minimum charge current) |

Example: 13.75 − 6.00 − 0.80 = **6.95 kW**.

**After discharging (from build 63)**

| Field | Default | Limits | Meaning |
| --- | --- | --- | --- |
| Household use margin (%) | 10 | 0–50 | RESS keeps this percentage more consumption than expected in reserve after discharging (see [Lower limit after discharging](#lower-limit-after-discharging)) |
| Always keep enough for the house | off | on/off | on: discharging to the grid always stops at the SoC needed for the expected use (with margin) until the next charge, even if exporting earns more. Off: the planner chooses per kWh what earns most (export or keep) |

### 6.2 Cycle margins and tariff formulas

| Field | Default | Limits | Meaning |
| --- | --- | --- | --- |
| Battery wear cost (€/kWh) | 0.03 | 0–1 | cost of a kWh through the battery; deducted from the selling price |
| Minimum cycle difference (€/kWh) | 0.05 | 0–1 | minimum difference between trough and peak to make a cycle, and for the first discharge quarter |
| Change start time from (€ in total) | 0.02 | 0–5 | from build 81: what a different division of the charge and discharge quarters must earn in total before the plan changes. This is the benefit over the whole plan, not per kWh. 0 = change at any benefit |
| Energy tax (€/kWh) | 0.1065 | 0–1 | building block for the formula proposal |
| VAT (%) | 21 | 0–50 | building block for the formula proposal (next to Energy tax) |
| Supplier purchase surcharge (incl. VAT, €/kWh) | 0.02 | −0.5–0.5 | building block for the formula proposal |
| Feed-in compensation/surcharge (incl. VAT, €/kWh) | 0.02 | −0.5–0.5 | building block for the formula proposal |
| Solar bonus multiplication factor | 1.10 | 1–2 | building block for the formula proposal |
| Maximum solar bonus per year (kWh) | empty | empty or more than 0 | from build 78: up to how many kWh of feed-in per calendar year your supplier pays the solar bonus. Empty = no maximum. See below |
| Purchase formula (p = quarter-hour price) | `p*1.21+0.02+0.1065` | valid formula | all-in purchase price |
| Export formula | `p` | valid formula | selling price outside the sun hours (or always, without solar bonus) |
| Export formula (including solar bonus) | `(p+0.02)*1.10` | valid formula | selling price during the sun hours |

**Formulas.** `p` is the bare EnergyZero quarter-hour price in €/kWh (excl. VAT). Only numbers, `p`,
`+ - * /` and brackets are allowed; a comma may be used as decimal sign. The formulas are evaluated without `eval` and tested on Save
with p = 0.1. An invalid formula is not saved.

The surcharges come after the VAT factor in the formula and are therefore amounts **including VAT**.

The formulas are **never rewritten automatically**. If you change VAT, energy tax, a surcharge or the solar bonus factor,
it is saved and you get a **proposal** that you can adopt yourself:

> purchase = `p*(1+vat/100) + purchase surcharge + energy tax`
>
> sale = `p`
>
> sale with sun = `(p + feed-in surcharge) * solar bonus factor`

From 1 January 2027 net metering ends in the Netherlands. From build 78 the proposal and the default formulas therefore follow what suppliers charge for 2027: you get the bare market price, without VAT and without energy tax, and during the day the surcharge and the solar bonus on top. Your own formulas stay as they are: check them yourself around that date against your supplier's terms.

**Maximum solar bonus** (from build 78). If your supplier pays the solar bonus up to a number of kWh per year, enter it here. RESS counts all feed-in between sunrise and sunset per calendar year, including feed-in from the battery, from its own measurements. Once the maximum is reached, RESS uses the regular export formula until 1 January: in the schedule, in *Statistics* and in the selling schedule for VRM.
Below the field you see how much has been used and for how many days there are no measurements. If the amount for a quarter hour is negative, the extra 10% does not count; this only works if your formula has the form `(...)*1.10`.

**Formulas from a date** (from build 75). In the *Formulas* section, click the text *Formulas from a date*; since build 78 this opens a pop-up. If your rates change, enter the date and the three new formulas in advance and click *Save*. Up to and including the day before, the regular formulas apply, after that these. Each quarter hour gets the formula of its own day, in the schedule and in *Statistics*.
RESS fills in nothing here itself and warns around 1 January 2027 if your export formula still contains energy tax or VAT and you have not entered new formulas. Once the formulas have taken effect, *Apply* moves them to the regular formulas.

**Repair amounts in Statistics** (from build 75). If your formulas were wrong for a while, correct them first, choose *From* and *Up to and including* and click *See what changes*. RESS fetches the market prices of those days again and shows how many quarters get a different price and what the difference is.
Nothing changes until you click *Repair*. The kWh stay the same and a copy of the old file is kept (`….voor-herstel`). This works with the default price source, for at most 400 days at a time.

### 6.3 Location and VRM

| Field | Meaning |
| --- | --- |
| VRM site ID | the number of your installation in VRM (3–10 digits) |
| VRM token | VRM access token (at least 20 characters, no spaces). Shown hidden; after saving you only see the last 4 characters. Leave empty = keep current token |
| Address | street, house number and town |
| Find GPS location | looks the address up via OpenStreetMap (Nominatim, NL/BE/DE) and fills in latitude and longitude; then the time zone is looked up automatically (Open-Meteo) |
| Latitude / Longitude | −90…90 and −180…180; can be edited by hand |
| Default | as long as no own location is saved, the flow uses Groningen (Grote Markt, 53.2192 / 6.5680). Save your own location after importing |
| Save | keeps location and VRM; sun times and the VRM selling schedule are recalculated and sent immediately |

With site ID and token the flow sends the **selling price schedule** to VRM (Dynamic ESS). Without site ID or token
nothing goes to VRM and a notice appears.

### 6.4 Battery and safety

| Field | Default | Limits | Meaning |
| --- | --- | --- | --- |
| Maximum SoC when charging (%) | 100 | 20–100 | charging stops at this SoC (see [Maximum SoC](#maximum-soc-when-charging)) |
| Battery full at (JK-BMS, V) | calculated | | the charge voltage (CVL) the JK-BMS reports during bulk/absorption, for example 57.00 V. Target of post-charging |
| Maximum charging time at 100% SoC (minutes) | 60 | 0–240 | how long post-charging to the CVL may take after a charge block; 0 = no post-charging (see [Post-charging to the CVL](#post-charging-to-the-cvl)) |
| Keep charging from SoC (%) | 100 | 80–100 | from build 75: post-charging only starts once the battery has reached this percentage |
| Adjust charging time automatically | on | on/off | from build 75. On: RESS adjusts the maximum charging time itself. Off: your value stays and the advice is shown below it |
| Keep charging car after 100% (minutes) | 60 | 0–240 | from build 75: how long the car keeps charging after 100% at most to balance its cells; 0 = stop at 100% |
| Battery capacity (at least 1 kWh) | 32 | 1–1000 | for the schedule and the live discharge control. Up to and including build 76 it could be 0. If it is still 0, RESS makes no schedule and the battery stays in standby until you enter the size |
| Efficiency charge+discharge (%) | 100 | 50–100 | round-trip efficiency; the selling price is multiplied by it |
| Maximum standby setpoint (±, W) | 2000 | 0–5000 | limit for the standby setpoint |
| Safe setpoint on error (W) | −50 | −2000…2000 | sent to the GX when a value is invalid or settings are missing |
| Safe minimum SoC on error (%) | 10 | 5–100 | the same for the MinSoC |
| Neutral setpoint when switching to DESS (W) | −50 | −2000…2000 | the setpoint is set to this as soon as DESS is switched on |
| Manual mode: duration (minutes) | 60 | 1–1440, between minimum and maximum duration | how long a manual mode lasts (buttons on Energy management and in the app) |
| Manual mode: minimum duration (minutes) | 15 | 1–240 | lower limit for the manual mode |
| Manual mode: maximum duration (minutes) | 240 | 15–1440 | upper limit; also the limit for extending |
| Manual mode: extend/shorten step (minutes) | 15 | 1–120 | step of the +15/−15 buttons |

The minimum duration may not be greater than the maximum, and the duration must lie in between.

**GX limits and ESS mode** (back in column 4 since build 78)

| Field | Meaning |
| --- | --- |
| GX ceiling charging (-1 = no limit, W) | `/Settings/CGwacs/MaxChargePower` outside charge and discharge blocks |
| GX ceiling inverter (-1 = no limit, W) | `/Settings/CGwacs/MaxDischargePower` outside charge and discharge blocks |
| GX max feed-in (-1 = no limit, empty = do not change, W) | `/Settings/CGwacs/MaxFeedInPower` |

For the GX fields: −1 = no limit, 0 to 30000 W, **empty = do not change**. It is only written when the value
really changes. The two **ceilings** are the values the Cerbo has outside the blocks and with Dynamic ESS; during a
charge or discharge block the control sets the Cerbo lower itself (never higher than the ceiling). If you change a ceiling during a
block, it is kept and written after the block. On the first start of build 38 the flow takes over the current values
of the Cerbo as ceiling.

**ESS mode on the GX** shows the current ESS mode and limits of the Cerbo:

- *OK: Optimized without BatteryLife* (mode 10–12) is the right mode;
- *NOTE: Keep batteries charged* (9): the flows do not control properly then;
- *NOTE: Optimized with BatteryLife*: BatteryLife adjusts the MinSoC itself.

**Weekly full charge** (from build 74, off by default, below the form with its own *Save* button)

| Field | Default | Choice | Meaning |
| --- | --- | --- | --- |
| Weekly full charge | off | on/off | once a week to 100% and then held at the charge voltage, so that the JK-BMS can balance the cells. Takes precedence over *Maximum SoC when charging* |
| Preferred day | none | Monday to Sunday | the day on which RESS prefers to do this |
| At the latest after (days since last full) | 14 | 7 to 14 | after this many days it happens in any case, even if it is expensive |

- If a charging session is already planned on the preferred day, or a full charge hardly costs extra, RESS continues charging to 100% that day. If the day is expensive and no charging session is planned, RESS moves it to a suitable day.
- The box below shows when the battery was last really full, with the cell difference, when it will happen again and roughly what it costs extra. When it is moved, the box turns orange and says from which day, and why.
- *Really full* is 30 minutes at the charge voltage with a cell difference of at most 10 mV, otherwise 60 minutes. Without a JK-BMS, 60 minutes at 100% counts. A battery that fills up by itself, for example from solar, counts too.
- RESS does not do this during a learning session, with RESS off or with Dynamic ESS on. If it does not succeed, RESS tries again on a next suitable day.

---

### 6.5 APIs

Column 6 has two expandable blocks. The header shows the source with the last status (green OK, orange attention, red error).
Each block has **Test** (one request with the filled-in, not yet saved fields; changes nothing), **Save** and
**Default** (resets the fields to EnergyZero or Meteoserver; only in use after Save). Keys are only stored on the Cerbo
(in memory and in the settings file), never in the flows or in git. The dashboard only shows the last 4 characters;
an empty key field on Save = keep the saved key, *Clear key* removes it.

**Electricity prices**

| Field | Default | Meaning |
| --- | --- | --- |
| Source name | EnergyZero | for notifications and the dashboard |
| URL template | `https://public.api.energyzero.nl/public/v1/prices?date={datum}&interval={interval}&energyType={energietype}` | placeholders `{datum}` (date), `{interval}`, `{energietype}` (energy type), `{key}`; must start with `http(s)://` and contain `{datum}`. An old template with `INTERVAL_QUARTER` in it also works |
| Date format | dd-mm-yyyy | or yyyy-mm-dd, dd/mm/yyyy |
| Energy type | ENERGY_TYPE_ELECTRICITY | for `{energietype}` |
| Interval quarter / hour (fallback) | INTERVAL_QUARTER / INTERVAL_HOUR | hour = fallback when the quarter-hour prices are not available yet (every hour = 4 quarters) |
| API key / Key as header | empty | empty header field = the key goes into the URL via `{key}` |
| Path to the list / Time field / Price field | base / start / price.value | where the prices are in the answer (dots for deeper fields). Time as ISO text or unix time |
| Price unit | €/kWh | or €/MWh, ct/kWh (converted to €/kWh) |
| Not yet available: status code / text | 404 / do not span | detects "quarter-hour prices not yet published" |

Save fetches the prices again immediately with the new source. The fetch times stay the same (see [Fetching prices](#fetching-prices)).
The price is the bare market price (p); VAT, surcharge and tax are calculated by the formulas in column 2. The price URL field in the app writes the same template.

**Solar forecast**

| Field | Default | Meaning |
| --- | --- | --- |
| Fetch solar forecast | off | on = fetch according to *Fetch every* |
| Source name / URL template | Meteoserver / `https://data.meteoserver.nl/api/solar.php?lat={lat}&long={lng}&key={key}` | placeholders `{lat}`, `{lng}`, `{postcode}` (from the address in column 3) and `{key}` |
| API key | | your own key from meteoserver.nl (free: 500 requests per month) |
| Fetch every | 2 hours | 1, 2, 3, 4 or 6 hours; after an error again within 1 hour at the latest |
| Path to the list / Time field (unix s) / Irradiance field (W/m²) | forecast / time / gr_w | each value applies to the hour that ends at the time |
| System efficiency | 85% | part of the sunlight that becomes power. With *Adjust automatically* (off by default) RESS moves it by at most 2% every night towards the measured yield, from 5 usable days. Days on which the inverters were limited do not count |
| Panels per orientation | | N, E, S, W and Flat roof on/off, per orientation power (Wp) and tilt (default 35°, flat roof 0°) |

Per hour the flow (tab 1.0, group 1.5) calculates the sun position halfway through the hour, splits the irradiance into direct and
diffuse light (diffuse 25% with clear sky up to 100% with full cloud cover), converts it to the plane of the panels per
orientation and multiplies by Wp and efficiency. The test shows the place, number of hourly values and the expected kWh for today
(rest of the day), tomorrow and the day after. The forecast is used in the rolling schedule (from build 61), the forecast in Statistics (from build 60), *Solar expected* and the Solar yield line in Energy management and in smart charging (from build 64).

### 6.6 Data

![Backup](docs/readme/6c-backup.png)

![Logbook](docs/readme/6d-logboek.png)

| Part | Function |
| --- | --- |
| Backup (was *Export*) | Puts all settings, the VRM token, the API keys, the Authenticator codes and your own account in one file, encrypted with your PIN. Statistics and other accounts are not included. You choose where: on the Cerbo (at most 5), on a USB stick or SD card, or on this computer or phone. In the list you tick backups to restore, download, copy or delete them; *Add file* adds one from your computer. If there are already 5, you choose which one may go; RESS never deletes one by itself. Administrators only, with access module 1.2.9. Do not share the file |
| Import (from build 70) | Opens a backup with your own PIN or otherwise asks for the PIN of the file (5 times wrong = wait 15 minutes), shows every difference with the current settings (or *No differences*) and asks *Are you sure?*; nothing changes until *Continue*. Restoring from the list works the same way. During the first-time setup *Import a backup* is on every screen |
| SD card (from build 73) | If there is an SD card in the Cerbo, RESS puts a copy of your history on it every night after 02:00. You see the state, the free space and the last copy. *Restore history from the card* only adds what is missing on the Cerbo. *Remove SD card* prepares it for taking out: wait for *You can take the card out*. If the card is gone, cannot be read or written, or is 75% full, an Administrator gets a pop-up after logging in. RESS only writes in its own folder `ress-backups`. A new card has to be prepared once, see [INSTALL.md](INSTALL.md#8-data-backup-and-removal) The car's charging charts (`laden_*.jsonl`) are included from access module 1.3.0. **Keep on the SD card** (from build 78): 1, 2, 5 years (default) or *Unlimited*, for everything on the card: history, charging charts and logbook. After that the oldest month is removed, earlier only if the card is 90% full. RESS never deletes backups. It also shows when the card is expected to be almost full. |
| Logbook (from build 74) | If there is an SD card in the Cerbo, RESS keeps a logbook on it: every attempt to fetch prices, every plan with its reason, planned next to done per quarter, the measurements every minute, commands to the Cerbo, operation, changed settings, restarts and notifications. From build 81 there is also a line when charging is planned but the battery is still not charging after 2 minutes. RESS writes once every quarter of an hour, in `ress-backups/logboek/`. With the button *Logbook* you choose a day and a kind of lines and download a day or a period (at most 31 days at a time). You choose how long it is kept with the SD card; a year is about 150 MB. It contains no PINs, keys, account names or address. Without a card there is no logbook, and nothing changes in the control. Only for an Administrator, with access module 1.2.9 |
| Statistics source | *Cerbo (own measurements)* (default) or *VRM*. With Cerbo, VRM is only used for a period without own measurements |
| Keep on the Cerbo (was *Look back to*) | 1, 3 or 6 months, 1 year (default), 2 or 5 years, or *Unlimited*. After that the oldest month is removed from the Cerbo. With an SD card inserted, only once that month is on the card (from build 78, with access module 1.5.0) |
| Maximum storage | 10, 25 (default), 50 or 100 MB. Above that the oldest monthly file is deleted each time (never the current month) and a notice appears |
| Storage | used (MB and number of monthly files, with a bar up to the maximum), oldest data, expected size for the chosen period, when the storage is expected to be almost full, free space on the Cerbo |
| Save | if the new choice deletes data, first *Continue?* with Yes/No |
| Fetch history from VRM | 7, 30 or 90 days or 1 year: fills in days that do not yet have (complete) own measurements with the quarter values from VRM (not EV charger and SoC). Own measurements always come first. One request per day, 2 seconds apart. Below the button you see the progress, what goes wrong if anything (for example a refused token) and afterwards from which date there is data |

The check on period and maximum runs after every completed quarter, every night at 00:20 and after Save.

**Safe writing** (from build 73): RESS first writes settings and statistics to a temporary file and then gives it the real name. If the power fails, the old file stays intact. If a file is unreadable after all, it is kept separately and never overwritten, with a notification.

### 6.7 Refresh

Sets how often the screens and the app get new data, and shows how much data that uses. The usage per choice comes from a measurement of your own installation.

| Part | How it works |
| --- | --- |
| Dashboard and app | per page 5, 10, 15 or 30 seconds, 1 or 5 minutes (Settings from 10 seconds). A button or form always works immediately; after a click the page refreshes at full speed for 8 seconds |
| Only refresh the open page | on by default: only a page that is open on some screen gets data. A page you open is up to date right away: after signing in all pages are loaded once in advance (about 0.1 to 0.3 MB) |
| App | follows the same intervals as the dashboard where possible: status and charger per page, large messages every 15 or 60 seconds at most. If nothing is open in the app, the status is sent every minute and the rest every 5 minutes. An older app keeps the pace of build 68. The columns *Dashboard* and *App* show the usage per hour of the open page |
| Internet | *Solar forecast* every 1, 2, 3, 4 or 6 hours, the same setting as in column 6. Electricity prices and the selling schedule for VRM have fixed times |
| Measuring and control | fixed: measuring every 5 seconds, controlling the inverters every 15 seconds. This happens on the Cerbo and uses no data |
| Expected per day | enter how many hours the dashboard and the app are open; *Daily total* is an estimate, with *at most* because the heaviest page counts |
| Save, Default | *Default* fills in the default values, *Save* stores them |

### 6.8 External devices

![External devices](docs/readme/6e-apparaten.png)

Column 9 (from build 78, Administrators only) shows what a device of your own measures, for example an ESP32 at your heat pump, your ventilation or a sensor in the garden.

- The device announces itself via MQTT on the GX and says which values it has. Click *Link a device* and choose it from the list. The values then appear, with the time of the measurement. Ten devices can be linked.
- **Nothing is controlled.** RESS only shows the values and does not use them in the schedule. A value that needs attention is shown in orange with *attention*.
- RESS recognises a heat pump with ESPAltherma by itself.
- The same block has *Battery level of the car (OBD2)*: the *Reader key* for the ESP32 and how long a measurement stays valid. You link the dongles on the [EV charger](#44-smart-charging) page. This needs access module 1.5.0.
- Building a device yourself? The rules for the firmware are in [docs/apparaat-firmware.md](docs/apparaat-firmware.md).

## 7. Access

Log in to the dashboard with **accounts**, a **PIN** and, for administrators, an **Authenticator code** (Google or Microsoft
Authenticator). The check takes place on the Cerbo, not only in the browser. This only works with the **access module** on the
Cerbo; installation and emergency access are described in [INSTALL.md](INSTALL.md#6-access-module-login-optional). Without the module, or as long as the
*Toegang* switch (access) is off (default), the dashboard works as always, without login.

### 7.1 Start screen

![Login](docs/readme/7-inloggen.png)

- Anyone not logged in gets the start screen *RESS dashboard – Choose your account* with a tile per active account
  (guests only if *Allow guest accounts* is on). The start screen follows the language of the dashboard.
- Three roles: **Administrator** (everything, including Settings and Access), **User** (view and operate, no Settings) and
  **Guest** (view only).
- Administrator: first the 6-digit code from the Authenticator (if *Enable Authenticator* is on), then the PIN.
  User and guest: only the PIN. If *Ask for PIN* is off, choosing an account is enough.
- 5 wrong codes or PINs = that account blocked for 15 minutes (padlock in the Accounts list).
- A session stays valid while the dashboard is open (up to 1 hour after its last contact). Below the build text in the
  side menu it shows who is logged in.
- A guest sees everything, but buttons, switches and forms are grey (*View only* in the side menu). The Cerbo discards
  a guest's actions, even if someone bypasses the browser. Language choice and the Statistics periods do work.
- A user does not see *Settings* in the side menu; the Cerbo discards actions on the Settings widgets by a
  user (list in tab 0, *Toegang: taal, kijken en meldingen*).
- **First login** (from build 76, access module 1.4.0): for an account created by an administrator you first choose your own PIN, your date of birth and one of five security questions.
  An existing account is only asked for the recovery details; *Later* skips that. A guest may leave them empty.
- **Forgot your PIN?** (from build 76) is below the PIN, also on the lock screen. If the date of birth and the answer are both correct, you choose a new PIN right away. The old one no longer works and other devices
  have to log in again. If something is wrong, RESS does not say which of the two. 3 wrong attempts = wait an hour, and another 3 within a day = only through an administrator. Normal login keeps working.
  - *I don't remember*: all administrators get a pop-up and a bar at the top of every page. Whoever clicks *Go to accounts* takes it on; for the others the notification disappears for 15 minutes. *Create temporary PIN*
    shows a 6-digit PIN once, which you pass on yourself. It works for 24 hours at most, until the user has chosen their own PIN.
  - An administrator can only do this without help if *Enable Authenticator* is on, and then with a code as well. Otherwise another administrator creates the temporary PIN, or it goes through Node-RED: see [INSTALL.md](INSTALL.md#6-access-module-login-optional).
  - Date of birth and answer are stored together as one hash. Nobody can read them back, they are not in the logbook and not part of a backup. A backup still needs the PIN it was made with.
- **Request access** (if *Allow access requests* is on): link below the accounts. Form with name, PIN (twice)
  and a note (optional). The request is an inactive account until an administrator approves or rejects it; it does not expire.
  At most 3 open requests, 1 per 10 minutes per device, and they count towards the 10 accounts. Every request appears in the notifications.
- At the bottom of the start screen `RoboSoftNL 2026 © · Pre-release 1.0.0 · Build N · Release DD-MM-YYYY` is shown (from build 64, with access module 1.2.4; with an older module only `RoboSoftNL 2026 ©`).
- **Import a backup** (from access module 1.2.7): shown until an Administrator has logged in for the first time. You first log in as Administrator, then the import screen opens by itself. From build 76, RESS itself asks on an empty Cerbo whether you want to restore a backup it found (Cerbo, SD card or USB stick), and after logging in whether the history from the SD card may be restored too.
- **View demo** (from access module 1.2.6): opens the demo with invented data, without a PIN. The link only appears if `ress-dashboard-demo.html` is next to the module on the Cerbo, see [INSTALL.md](INSTALL.md#6-access-module-login-optional).

### 7.2 Lock and Sign out

- At the bottom of the side menu, below *Settings*, are two buttons (only when someone is logged in):
  - **Lock** (blue): the dashboard goes to the lock screen of the same user. Only the PIN is needed,
    no need to choose an account. If there has been no activity for more than **1 hour**, first also the Authenticator code (if it is on).
    Wrong PINs count towards the block (5 wrong = 15 minutes). After 12 hours locked the session expires.
  - The same with **2x arrow right**, holding the second press for half a second.
  - **Other account** (from access module 1.2.5) is shown below every PIN and Authenticator code, also on the lock screen. There it logs off the
    locked user and shows the account choice; logging in then goes through all the normal checks.
  - **Sign out Administrator**, **Sign out User** or **Sign out Guest** (red): asks *Are you sure?* with **Yes** / **No**; Yes ends the session and shows the start screen.
- **Authenticator code remembered**: after a correct code the Cerbo remembers this for that browser and account (cookie `ress_code`).
  Signing out and in again, or unlocking, within **1 hour of the last activity** then only asks for the PIN.
  Other device or browser, other account, more than 1 hour idle, a new PIN or another role = the code again.
- **Lock automatically** after the time in *5. Access* without activity (clicking, typing, moving, scrolling). An
  invisible dashboard counts as no activity: the computer locked manually or automatically, screen saver,
  other tab or minimised. After sleep the sleep time counts. The Cerbo also keeps track itself, so it
  also works when the browser is closed or asleep.
- While the dashboard is locked, the browser gets no data and the Cerbo refuses all actions.
- Locking only works with *Ask for PIN* on (otherwise there is nothing to unlock with); then the button is hidden.

### 7.3 Settings > 5. Access

| Part | Function |
| --- | --- |
| Ask for PIN | Asks for the PIN when logging in. Can only be switched off when the Authenticator is off. |
| Enable Authenticator | Administrators confirm with an Authenticator code. Only possible when at least one code is linked; switches *Ask for PIN* on as well. |
| Accounts | Pop-up with Name, Role, Active (switch), Last used and ✎ (edit). At the top the **Requests** block (orange) with name, date, note, a role choice (Guest, User or Administrator), **Approve** and **Reject**. *New account*: name, Administrator, User or Guest, PIN (4 to 8 digits, twice, with eye icon), Active. When editing: empty PIN = do not change. At most 10 accounts; there must always be at least one active administrator. |
| Create temporary PIN (from build 76) | In the Accounts pop-up, under *Forgot PIN* or at ✎. For your own account another administrator has to do this. |
| Allow guest accounts | All guests on or off at once (off = guests logged out immediately). |
| Requests | Opens the Accounts pop-up; the orange number is the number of open requests. |
| Allow access requests | Shows the *Request access* link on the start screen (default off). Existing requests stay when you switch it off. |
| Lock automatically after | Drop-down: 5, 10, 15 (default), 30 or 60 min, or Never (only with the button). Only works with *Ask for PIN* on. |
| Update Authenticator | Pop-up with at most 5 QR codes: *QR code x of y* with date, label, New/Previous/Next/Delete. A new code shows the QR code and the key; after *Link* with a code from the app it becomes **Active** and the QR code can no longer be seen. *Close window* keeps the label and shows the changes for 5 seconds. Green tick = at least one code linked. |
| Install / update module (from build 70) | Appears if the access module on the Cerbo is missing or older than 1.5.1. If it is older, the dashboard also opens *Settings* with a pop-up by itself (Administrators only; *Later* closes it until you open the dashboard again; once the module has been placed, that button is called *Close*). Installs the module with one click, with a backup of what was there, or shows the steps via SSH. Then switch Node-RED on the GX off and on once. |
| Install the QR file (from build 78) | Appears if the module is fine but the file for QR codes is missing on the Cerbo. One click puts it back. |

At the bottom is a summary (number of accounts, administrators, users, guests, linked Authenticators, open requests, locked sessions) and who is logged in.
If access is off, the switches are grey with an explanation; you can already prepare Accounts and Authenticator.
Only an administrator can change this. Every change appears in the *Latest notifications*.

### 7.4 Node-RED, tab 0. Toegang

- **0.0 Hoofdschakelaar RESS** (main switch RESS, from build 69): *RESS AAN* / *RESS UIT* (on/off), see [Main switch RESS](#main-switch-ress).
- **0.1 Toegang aan of uit (access on or off, login)**: *Toegang AAN* / *Toegang UIT* (access on/off, default OFF). ON is only possible with an active administrator.
  This is also the **emergency access** when the dashboard can no longer be reached.
- **0.2 Switches**: *Pincode vragen* (ask for PIN), *Authenticator* and *Gastaccounts* (guest accounts) ON/OFF, with the same rules as the dashboard.
  The states are shown as node status below the functions. *Automatisch vergrendelen* (automatic lock) shows the chosen time and the number of locked
  sessions; *Vergrendelen na 15 min* / *Vergrendelen nooit* set it here too.
- **0.3 Link**: passes the language to the start screen, says which widgets guests may use and which only administrators
  (Settings), and puts the module's notifications in the notification list.

### 7.5 Accounts from the app

| Topic | Direction | Content |
| --- | --- | --- |
| `robosoft/ress/accounts/lijst` | to the app (retained) | `accounts` (id, naam, rol, actief, laatst, geblokkeerdMin), `aanvragen` (id, naam, toelichting, aangevraagd), `aanvragenToestaan`, `rollen`, `gast`, `toegang`, `pincode`, `auth` |
| `robosoft/ress/accounts/opdracht` | from the app | `actie` (nieuw, wijzig, actief, verwijder, goedkeuren, afwijzen), `id`, `naam`, `rol` (beheerder, gebruiker, gast), `pincode`, `actief`, `ref` and `beheerder` {`naam`, `pincode`} |
| `robosoft/ress/accounts/antwoord` | to the app | `ok`, `fout`, `actie` (also `pincode`), `ref`, with `pincode` also `geblokkeerdMin` and `over` |
| `robosoft/ress/accounts/inloggen` | from the app | `id` or `naam`, `pincode`, `code` (administrator if *Enable Authenticator* is on), `apparaat`, `ref`; with `alleenCode` = true only check the code, then send `bewijs` along with the PIN (module 1.2.3) |
| `robosoft/ress/accounts/inloggen/antwoord` | to the app | `ok`, `fout`, `id`, `naam`, `rol`, `code` (code was needed), `alleenCode`, `bewijs` (after a correct code, valid for 5 minutes), `geblokkeerdMin`, `over` (attempts left), `ref` |
| `robosoft/ress/accounts/pincode` | from the app | change own PIN: `id` or `naam`, `oud`, `nieuw` (4-8 digits), `apparaat`, `ref`; answer on `accounts/antwoord` |
| `robosoft/ress/toegang/gast` | from the app | `aan` (true/false), `ref` and `beheerder` {`naam`, `pincode`} |

Every command from the app must include the name and PIN of an active administrator (counts towards the block). Only as long as
there is no active administrator yet may the app create the first one without a check. PINs can only be set, never
read back. Logging in and changing your own PIN work without an administrator, with the same block as the start screen (5 wrong =
15 minutes, shared with the dashboard); they also work when access is off. A changed PIN applies immediately, also on
the dashboard (anyone logged in there with that account has to log in again). Live only: without a connection to the Cerbo no change.
Requesting access is only possible on the dashboard's start screen; approving and rejecting also in the app. The app is a separate project: [RESS-App](https://github.com/Robje72/RESS-App).

---

## Behind the scenes: how RESS calculates

### Switching between DESS and RESS

- **DESS on:** DESS Mode 1 to the GX, the *DESS minimum SoC* to `MinimumSocLimit`, the grid setpoint to the
  *neutral setpoint* (so no old RESS setpoint remains), and any manual mode ends.
  After that RESS writes nothing to setpoint and MinSoC.
- **DESS off:** DESS Mode 0 and RESS takes over control (fetching prices, calculating blocks, sending every 15 s).
- If DESS is changed in VRM or on the GX, tab 1.0 notices this via `/Settings/DynamicEss/Mode` and the
  dashboard follows. After its own switch the read-back mode is ignored for 10 s, so an old value cannot undo the choice.

### Sun times and selling schedule to VRM

Every night at 00:05 (and at start-up or after a change) tab 1.0 calculates sunrise and sunset for the
configured location (standard solar position algorithm, solar altitude −0.833°). Sunrise is rounded **up** and sunset
**down** to a quarter. With the solar bonus on, the selling schedule looks like this:

| From | To | Formula |
| --- | --- | --- |
| 00:00 | sunrise | export |
| sunrise | sunset | export with solar bonus |
| sunset | 00:00 | export |

This schedule goes to the VRM API for every day of the week as `sellPriceFormulaSchedule` (`PATCH …/dynamic-ess-settings`).
If token and site ID are not loaded yet just after start-up, the flow waits up to 60 s. An error (for example HTTP 401/403:
token or site ID invalid) appears in the notifications.

### Fetching prices

- The source can be set in [6.5 APIs](#65-apis) (default EnergyZero).
From build 63:

| Moment | Today | Tomorrow |
| --- | --- | --- |
| Node-RED start | fetch if the prices are missing (or hourly prices are in place) | between 13:00 and 21:00 one attempt straight away; after 21:00 also one attempt if the quarter-hour prices are missing |
| 00:00 – 13:00 | nothing, unless the prices are missing | nothing (status *will be fetched from 13:00*) |
| 06:00 | hourly prices because the quarter-hour prices were not in yesterday at 21:00: one more attempt | – |
| 13:00, 14:00 … 21:00 | 13:00: still hourly prices? Then one more (last) attempt | every full hour, until the quarter-hour prices are in |
| *Recalculate*, *Save* | fetch immediately | fetch immediately, only from 13:00 |

- If the source answers the quarter-hour request with 404 *prices do not span the whole requested date* (not yet published), the
  **hourly prices** are fetched once (every hour = 4 quarters with the same price) and used for planning. If the
  quarter-hour prices come in later, they replace the hourly prices and planning is redone (from the current quarter).
- No quarter-hour prices at 21:00 yet: notice *the hourly prices remain, one more attempt at 06:00*. If 06:00 fails too: one more
  at 13:00; after that the day stays on hourly prices. Quarter-hour prices in after all: notice *in after all, planning renewed*.
- Whether a day has hourly or quarter-hour prices is stored in the price table itself (`uurprijs` per quarter), so it is known after a restart too.
- A network error or another error for *tomorrow* counts as an attempt; the next full hour is the retry.
- On an error for *today* without prices: 3 attempts per round with 5 minutes in between, 45 minutes wait after a failed round,
  at most 3 rounds (9 attempts, about 2 hours). From build 74, RESS then continues every quarter of an hour until the prices are there.
- **After a restart (build 74)** the prices of today and tomorrow are there again right away: RESS keeps them in `ress_geheugen.json`, together with the solar forecast, a manual mode, the charge target of the current block and the last 50 notifications.
  The rates are calculated with your current formulas. If you change the price source, RESS fetches everything again.
- **Watchdog (build 74).** Every minute RESS checks whether the prices and the solar forecast are there. If something is missing, *RESS*, *Statistics* > Tomorrow and *Latest notifications* say what is missing, why, when the next attempt is and what RESS does meanwhile.
  For tomorrow the notification comes from 15:00. Once solved, a notification says they are in.
- Up to and including build 62, today and tomorrow were requested every hour (also at night), every day at 16:30, and with hourly prices every 15 minutes until 21:00.
- Only quarters that really fall on that day are used. On daylight-saving changeover days there are 92 or 100.
- Every night at 00:15 tables older than yesterday are cleaned up.

Per quarter the following is calculated: **purchase** = purchase formula(p), **export** = export formula(p), or with solar bonus between
sunrise and sunset if the solar bonus is on.

### Rolling schedule (from build 61)

Node *Doorlopende planning (vandaag en morgen)* (rolling schedule, today and tomorrow) in tab 2.0 recalculates after every new price table, after *Recalculate* and every
5 minutes. The old planning per day (up to and including build 60) was removed in build 77.

1. **Timeline**: all quarters with a price from the current quarter up to the last known price, across midnight. From build 69 the timeline always covers 48 hours: quarters
   without a price get the average price of the same time of day. There it only charges for the house, never for trading.
2. **Start**: the current SoC and the battery capacity (measured if recent).
3. **Per quarter** three choices, with what then happens:

| Choice | Battery | Limits |
| --- | --- | --- |
| Charge | the full charge setpoint (day/night) in; the house and the efficiency loss come from the grid. Less only if connection limit − consumption + solar is tighter (from build 63; before that charge setpoint + solar − consumption, times the efficiency) | up to *Maximum SoC when charging*; no separate charge quarter for less than a quarter of a quarter |
| Discharge | discharge setpoint + consumption − solar out | down to *Discharge minimum SoC* (with *Always keep enough for the house*: down to the lower limit below) |
| Standby | solar − consumption in or out | between *Standby minimum SoC* and 100% |

   Costs: import × purchase price, export × selling price; efficiency √(efficiency) when charging and when discharging; per discharged
   kWh the wear cost and the minimum cycle difference. Solar from the solar forecast, consumption = average of the same quarter
   over the past 7 days (own measurements; otherwise the night consumption).
4. **Best series of choices** over the whole timeline (dynamic programming over the energy in the battery, steps of 0.1 kWh).
   Energy left at the end counts at the lowest purchase price, so it does not charge for after the end of the timeline. If a series would let the battery drop below the minimum while the house needs power, that counts heavily: the planner then prefers to charge earlier.
5. **Check per cycle**: discharge only if net export (average) − charge price (average) ≥ minimum cycle difference
   and at least 1 kWh is discharged; otherwise that part becomes standby and it is recalculated.
6. **Charge target**: the highest planned SoC, limited to the *Maximum SoC when charging*. The setting *Charge target without discharging* was removed in build 64.
   The price of the energy in the battery is the weighted average of what was charged (from build 64).
7. **Current quarter**: keeps the choice of the previous calculation.
8. **Calm plan** (from build 81): the previous division is calculated again with the SoC, prices and forecasts of now. If the new one is better by less than *Change start time from* in total, the previous one stays. A battery that is about to run empty weighs heavily, so then the plan does change.
9. **Charging power reached** (from build 81): if the battery charges more slowly in practice than the charge setpoint, the plan uses the measured power. It comes from the last 7 days, separately for day and night, and needs at least 3 charge quarters. The control keeps asking for the power you set.

**Output.** `planning_doorlopend` (per quarter and per cycle) and, for the control, the charts and the app, the known
format per date (`stroomprijzen_blokken_dd-mm-jjjj`). A cycle across midnight is listed on both days. The charge block has
a list of charge quarters: the control only charges in those quarters and is in standby in between (without post-charging).
Standby blocks never overlap a charge or discharge quarter of another cycle.

### Lower limit after discharging

From build 63 every cycle with discharging gets a **lower limit**: the SoC at which discharging to the grid stops, so the battery
can cover the house until the next charge.

- **Household use after discharging**: from the last discharge quarter to the first quarter of the next charge, per quarter
  consumption × (1 + margin) − solar; the largest shortfall along the way counts (solar in between charges the battery again).
- **Switch off** (default): lower limit = the planned SoC after discharging + the extra consumption from the margin. The planner has
  then already chosen per kWh between exporting and keeping.
- **Switch on**: lower limit = *Standby minimum SoC* + household use (with margin) / capacity, and the planner takes it into account too.
- Never lower than *Discharge minimum SoC*.
- In `stroomprijzen_blokken_*`: `ontlaad_blok.ondergrens_soc_pct`, `huis_kwh`, `huis_tot` and per discharge quarter `verbruik_kwh`.

### Control every 15 seconds

Every 15 seconds tab 2.0 determines the mode (if DESS is off). Order:

1. **Manual mode active?** Then that mode (see 1.2).
2. **Is a battery learning session running?** Then charge, discharge or rest according to the session (see [5.1](#51-battery-health)).
3. **In a charge block, or post-charging?** Charge with the day or night power, MinSoC = *Charge minimum SoC*.
4. **In a discharge quarter?** Discharge (see [Live discharge control](#live-discharge-control)).
5. **In a standby block?** Standby.
6. Otherwise: **standby** with *No active block* (or *No schedule for <date>* if there are no prices).

**Day or night:** day is from *Day mode* to *Night mode*, night the rest. That determines which charge and discharge power applies.

Then the inverter limits are set (see below). The setpoint, the MinSoC and the limits only go to the GX (`/Settings/CGwacs/AcPowerSetPoint` and
`/Settings/CGwacs/BatteryLife/MinimumSocLimit`) if they **differ from the current value on the GX**.

### Charging and discharging via the inverter limits

RESS controls the battery power not only with the grid setpoint, but also with the limits of the GX. Charging has been done
via the **DVCC max charge current** (`/Settings/SystemSetup/MaxChargeCurrent`) since build 40: if DVCC is on (always with a
BMS via CAN bus), the Cerbo ignores *MaxChargePower*.

| Mode | Grid setpoint | DVCC max charge current (`MaxChargeCurrent`) | Max inverter power (`MaxDischargePower`) |
| --- | --- | --- | --- |
| Charge | the **connection limit** (e.g. 13750 W) | charge day/night max / battery voltage, rounded in A (at most the ceiling; only a new value at 3 A difference) | ceiling |
| Discharge | −discharge power, plus the solar power (see below) | ceiling | the grid setpoint, at most the ceiling |
| Standby / no block | standby setpoint | ceiling | ceiling |
| Dynamic ESS on | (not by RESS) | back to the ceiling once | back to the ceiling once |

A ceiling is only taken over from the Cerbo if RESS did not write that value itself and the last write was more
than 60 s ago.

When charging, the grid may thus supply up to the connection limit: the house gets what it needs and the battery charges at exactly
the configured power. The active mode then shows for example `accu max 109A (~5982W), net tot 13750W` (battery max, grid up to). If a ceiling is
still unknown, the control works as before build 38, only with the grid setpoint. A limit is only written
when it changes, and not the same value again within 60 s (the setting is stored in the Cerbo's flash memory).

<a id="discharging-with-solar"></a>**Discharging with solar.** While discharging, the Multi keeps the grid at the grid setpoint. Without
adjustment the sun would take over part of the export and the battery would stay fuller than planned. That is why in a
discharge quarter the current solar power (MPPT plus AC-PV, group 2.8) is added **on top of** the planned battery power:

> grid setpoint = −min(connection limit, GX max feed-in, planned battery power + solar power)

The solar power is rounded to 250 W and only adjusted at 500 W difference (fewer writes). A solar measurement
older than 2 minutes does not count.

**Do not discharge the battery into the car.** If the car is charging (more than 500 W) and there is no charge or discharge block, the grid
setpoint goes up by the EV charger power (rounded to 250 W, at most the connection limit).

### Post-charging to the CVL

A SoC of 100% does not mean the battery is really full. After a charge block RESS therefore keeps charging until the battery voltage
has been at the charge voltage (CVL) of the JK-BMS for **2 minutes** (margin 0.05 V), for example 57.00 V. Conditions:

- the charge block has just ended, there is no manual mode and *Maximum SoC when charging* is 100%;
- the JK-BMS gives a fresh voltage and CVL (the last 2 minutes);
- *Maximum charge time at 100% SoC* is greater than 0.
- the battery has reached *Keep charging from SoC* (from build 75, 100% by default). If the schedule stops earlier, for example at 80%, there is no post-charging.

Post-charging stops when the battery is full, when a discharge quarter starts, on a manual mode, or after the maximum time.
If the battery is not full by then, the maximum time is **extended by 15 minutes** (up to at most 240 min) and saved:
this way the flow learns how long your battery needs. Every start, end and extension appears in the notifications.
If *Adjust charging time automatically* is off (from build 75), your maximum time stays and Settings > 4 only shows the advice.

### Night consumption

From night mode start to day mode start tab 2.0 measures the household consumption once a minute (L1 + L2 + L3, `/Ac/Consumption`).
Minutes in which the car is charging (and up to 2 minutes after) do not count. At day mode start the average in kW is
recorded, if at least 30 minutes were measured; otherwise the previous value stays. Settings > 1 uses this night consumption
for *Charger max*. You can change it yourself; the next morning it is measured again. On
Save the field only overwrites a newer measurement if you changed the value yourself.
If *Adjust night consumption automatically* is off (from build 75), the field no longer changes by itself and the measured value is shown below it.

### Maximum SoC when charging

If *Maximum SoC when charging* is lower than 100%, charging stops as soon as the SoC reaches that value (standby). In a planned
charge block charging is only allowed again when the SoC drops **2% below the maximum** (hysteresis). Manual charging stops
at the maximum for good. For the daily charge block without discharging there is no hysteresis: after the charge target
the battery stays in standby until the end of the consecutive charge quarters. The next planned charge quarter charges again, even if RESS added it to
the same charge block later (build 79).

### Live discharge control

With a battery capacity greater than 0 and a known SoC, discharging is redistributed from the end of the
charge block (without charge block: one quarter before the first discharge quarter), once every 5 minutes and at every new quarter.
The SoC itself is monitored every round:

> available energy (kWh) = capacity × (live SoC − lower limit) / 100 − expected household use in the remaining discharge quarters

The lower limit is that of the cycle (see [Lower limit after discharging](#lower-limit-after-discharging)), at least the *Discharge minimum SoC*;
during discharging it is also the MinSoC on the Victron. If the lower limit is reached, standby follows (*ONTLADEN gestopt bij xx%:
rest bewaard voor het huis*, discharging stopped at xx%: rest kept for the house). Up to and including build 62 this was the discharge minimum SoC, without the household use.

1. For each remaining discharge quarter: maximum energy = full discharge power of that quarter (day or night) × 0.25 hour
   (for the current quarter only the part that is left).
2. The available energy is first given to the **most expensive** quarters, at full power.
3. The quarter where the energy runs out gets the remainder: **discharge more slowly** (power rounded to 50 W).
4. The other quarters get nothing: **wait**, and the MinSoC is set to the current SoC (not higher than the
   standby MinSoC, not lower than the discharge MinSoC), so the household use does not drain the battery and the GX does not charge from the grid.
5. If there is more energy than planned (for example from solar after the charge block), every planned quarter discharges at full
   power. The schedule takes what is left into account: it recalculates every 5 minutes and can add quarters.

Below 100 W there is no discharging. At the end of every charge block the SoC is compared with the target; at 3% or more
too low a notice follows and this distribution makes sure the available energy goes to the most expensive quarters.

### Effective battery capacity

Tab 2.0 measures the real capacity: the energy into or out of the battery (power × time) divided by the SoC change.

> measurement (kWh) = |energy| / (|SoC difference| / 100), after every 5% SoC difference in the same direction
>
> new value = 0.7 × previous value + 0.3 × measurement, limited to 50–120% of the configured capacity

A measurement is valid for 48 hours. If the direction changes or the power drops out for more than 60 s, the measurement starts again.

---

## Safety and fail-safes

| Situation | What RESS does |
| --- | --- |
| SoC unknown, older than 60 s or **frozen** | no discharging (standby) |
| Frozen SoC | the SoC does not change while more than max(1 kWh, 4% of the capacity) went into or out of the battery. Charging at 99–100% does not count (absorption). Notice *SoC reading frozen* |
| Charge mode with negative setpoint, discharge mode with positive setpoint, or a setpoint that is not a number | **safe setpoint** to the GX + notice |
| Setpoint greater than the connection limit | limited to ± connection limit |
| Inverter limit invalid (not −1 and outside 0–30000 W) | not written |
| MinSoC less than 5, greater than 100 or not a number | **safe MinSoC** |
| First-time setup not finished (from build 70) | standby at −50 W, no charging or discharging; buttons and app commands are refused |
| Settings missing while DESS is definitely off | safe setpoint and safe MinSoC |
| DESS switches on | setpoint to neutral, MinSoC to DESS minimum SoC |
| Invalid input in the dashboard | nothing saved, notice with all errors |

### Main switch RESS

![RESS is off](docs/readme/7b-ress-uit.png)

From build 69 the group **0.0 HOOFDSCHAKELAAR RESS** is at the top of tab *0. Toegang*, with *RESS AAN* (on) and *RESS UIT* (off). The state is kept after a restart (`ress_hoofdschakelaar.json`).

- **Off**: RESS no longer controls, plans or fetches anything. Grid setpoint, MinSoC, charge and inverter power and the DVCC charge current go back to their normal value once. RESS reads them back and tries
  again every 15 seconds until they are correct. After that it writes nothing, so you can change them on the Cerbo yourself. If Dynamic ESS is on, RESS leaves everything as it is.
- **Victron** then controls the battery itself (self-consumption down to *DESS minimum SoC*, or Dynamic ESS). Smart charging and a running learning session stop, and the charge timer of the app does not start. A car that is already charging on the timer stops at the set time.
- **Statistics** keep measuring. All pages show *RESS is off*, with the real state of Dynamic ESS and today's figures; the app gets the same state.
- **On**: RESS fetches the prices, plans again and resumes control after about 20 seconds. The choice for Dynamic ESS from before switching off is restored.
- Switching on and off is only possible in Node-RED, not in the dashboard or the app. If the file is damaged, RESS stays off to be safe, with a notice.
- If you want to stop Node-RED or remove the flows, switch RESS off first and wait for *losgelaten* (released). Going back to build 68 or older switches RESS on again, because those builds do not know the switch.

---

## Folders, tabs and importing

### Folders

| Folder | Content |
| --- | --- |
| `flows/aangepast/` | The current separate tabs 0. Toegang, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0 and 9.0. Here the groups keep their old position; `tools/indeling.py` moves them closer together in the import file. |
| `handleiding/` | The texts of the guide in five languages, the structure and the panel. `python3 tools/handleiding.py` puts them in tab 5.0 and checks them. |
| `demo/` | The demo of the dashboard in one HTML file. Made with `node bouw.mjs` in `tools/demo/` (run `npm install` once first). |
| [`INSTALL.md`](INSTALL.md) | Installation, update and removal instructions, in five languages (`INSTALL.nl.md`, `.de`, `.fr`, `.es`). Checked with `python3 tools/installatie.py`. |
| `cerbo/` | The access module for Node-RED on the Cerbo (do not import: the dashboard installs it, or you copy it yourself; see [INSTALL.md](INSTALL.md#6-access-module-login-optional)). |
| `flows/RESS-Node_Red-Dashboard_…_buildN_YYYY-MM-DD_HHMM.json` | All tabs in one import file, with build number, date and time of build (Dutch time). Made with `python3 tools/alle-flows.py`. |
| `docs/readme/` | The images of this README. |
| `vendor/` | Source code of `@victronenergy/node-red-contrib-victron` and `victron-vrm-api`, packed (`.tgz`), for reference only. |

### Tabs

The tab names in Node-RED are in Dutch.

| Tab | Purpose |
| --- | --- |
| 0. Toegang | Main switch RESS, and the switches of the access (accounts, PIN, Authenticator, guests), emergency access |
| 1.0 DESS-RESS Zonnetijden en Verkoopprijs | Switching DESS/RESS, central manual mode, sun times, selling schedule to VRM, reading back DESS Mode |
| 2.0 Prijzen, Blokken & Victron Uitsturing | EnergyZero prices, block calculation, every 15 s setpoint, MinSoC and limits to the GX, capacity measurement, measuring night consumption (2.7) and solar power (2.8), settings file |
| 3.0 Dashboard Statistieken | Statistics page: fetching and showing VRM statistics, live grid power |
| 4.0 Dashboard 2.0 | Energy management, RESS and Settings pages (with column 5. Access), session in the side menu |
| 5.0 Dashboard Taal & Vertaling | Language choice NL/EN/DE/FR/ES, the build line in the side menu, browsing with the arrow keys, the first-time setup, Quick setup, backups and importing |
| 6.0 App-koppeling (MQTT) | Link with the RESS app via `robosoft/ress/*` |
| 7.0 Dashboard Laadpaal | EV charger page, smart charging and the charge timer (`robosoft/evtimer/*`) |
| 8.0 Dashboard JK-BMS | JK-BMS page |
| 9.0 Accugezondheid | Battery health page: continuous measurement and the learning session |

### Importing

Follow [INSTALL.md](INSTALL.md): [first installation](INSTALL.md#2-first-installation), [updating an existing dashboard](INSTALL.md#4-updating-an-existing-ress-dashboard)
or [next to your own flows](INSTALL.md#5-next-to-your-own-flows-or-dashboard). In short:

- Import the newest `flows/RESS-Node_Red-Dashboard_…_buildN_….json` in one go, after deleting the old tabs and config nodes. That keeps the link nodes between the tabs intact.
- Never choose *Import copy*: every node then gets a different ID.
- If you do import separate files from `flows/aangepast/`, do 2.0, 1.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 3.0, 0. Toegang and check the link nodes "Naar Flow …".

### App link (6.0)

- **To the app (retained, on a change and at least every 5 minutes):** `robosoft/ress/status`, `schema`, `analyse`, `meldingen` and `instellingen`.
- **From the app:** `robosoft/ress/cmd`. Commands go via the same link nodes as the dashboard buttons.
- **Settings from the app** go through a copy of the form functions of 4.0, with the same checks; the result goes to `robosoft/ress/antwoord`.
  Since build 44 `nachtverbruikKw` and `standaardDuur` (manual mode) can also be set from the app.
- **Devices (build 64):** `robosoft/ress/status` contains `apparaten`, the same list as under Active mode (`id`, `soort`, `naam`, `stand`, `vermogenW`, `tekst`, `sub`). `laadDoelZonderOntladen` is no longer in the settings; an older app that sends it is ignored. Showing it in the app needs an app update.
- **Build 77:** `robosoft/ress/status` contains `build`, the number of the RESS build that is running. `minBlok`, `maxOntlaadKwartieren` and `maxLaadKwartieren` are no longer in the settings; an app that sends them is ignored. `accugezondheid` contains `omvormers`, the efficiency per month.
- **Schedule:** per quarter `kwh` = expected energy on the grid side (since build 54), `soc` = target SoC, `gemeten` (measured) and `prognose` (forecast) for the battery line.
- **Solar in the schedule (build 65):** every quarter also has `zon` = expected solar yield in kWh; `null` if there is no forecast for that quarter.
- **New in build 68**, for app versions that show it: `robosoft/ress/laden` (smart charging, with commands), `statistieken/history` (any day on request), `statistieken/verwachting` (forecast),
  `zonAccu` in the schedule, `accugezondheid` (with commands) and `verversen` (with commands). Every command gets an answer with the reason if something is not possible. All messages are described in
  [`docs/app-koppeling.md`](docs/app-koppeling.md) (in Dutch).
- **New in build 69:** `status` contains the main switch, the last measurement, the real state of Dynamic ESS and the learning session; `schema` contains `voorlopig` (after the last known price). The app reports the open page on `robosoft/ress/app/open`;
  the pace follows [6.7 Refresh](#67-refresh). `robosoft/ress/verversen` has been removed. If RESS is off or a learning session is running, a command gets the answer `uit` or `leersessie`.
- **New in build 73:** `statistieken/kosten` (amounts), backups and the SD card via `installatie/cmd` (create, list, restore, copy, delete, remove card) and `sdKaart` in `status`. RESS now handles `robosoft/evtimer/set` itself; topics and fields are unchanged.
  With `module` and `bewaar` the app must now also send the name and PIN of an Administrator, except as long as there is no Administrator yet.
- **New in build 74:** `prijzen` in `status` (what is missing and why), `volLaden` in the settings with the command `volladen`, `ev` and `laadpaal` in `statistieken/verwachting`, and the logbook via `installatie/cmd` (`logDagen`, `logDag`).
- **New in build 75:** the commands `formules` and `herstel`, `formulesVanaf`, `herstel` and the switches in the settings, `redenen` and `doorladen` for the charger, `autoLaden` per quarter in the schedule, and the charging chart via `statistieken/laden`. See [docs/app-koppeling.md](docs/app-koppeling.md).
- **New in build 76:** `accounts/herstel` (forgotten PIN and first login), `vergeten` in `accounts/lijst`, `instellen` when logging in, three new commands for accounts and `laag` in the Smart charging schedule. See [docs/app-koppeling.md](docs/app-koppeling.md).
- **New in build 78:** `versie` in `status` (Pre-release 1.0.0), `robosoft/ress/apparaten` (external devices, in the app for an Administrator only), the battery level and data of the car in `robosoft/ress/laden` with four commands, `zonMaxKwh` and `zonnebonusMax`, `planMorgen` in the forecast and the storage forecast in `sdKaart`. See [docs/app-koppeling.md](docs/app-koppeling.md).
- **New in build 80:** `robosoft/ress/waarschuwingen` (the battery does not follow the plan, with start and end time) and `robosoft/ress/verloop` (a day of planned next to actual, on request). See [docs/app-koppeling.md](docs/app-koppeling.md).
- **New in build 81:** `wisselVoordeel` in the settings and `laadvermogen` in `robosoft/ress/status`. See [docs/app-koppeling.md](docs/app-koppeling.md).
- **Account management (build 53):** `robosoft/ress/accounts/lijst`, `opdracht`, `antwoord` and `robosoft/ress/toegang/gast`, see [7.5](#75-accounts-from-the-app).
- The tab is built with `tools/app-koppeling/bouw.py`. If you change a form function in 4.0, run
  `python3 tools/app-koppeling/bouw.py` and then `python3 tools/alle-flows.py`.

### Not in this repository

The VRM token, the settings file `ess_dashboard_instellingen.json` and the access file `ress-toegang.json` from the Cerbo (they contain sensitive data).

## License

RESS is available under the [MIT License](LICENSE). Use it at your own risk: RESS controls your inverters and comes without any warranty. For software by others in this repository, see [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md). RESS is not a product of Victron Energy.
