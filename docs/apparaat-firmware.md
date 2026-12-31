# Requirements for devices that connect to RESS

**English** · [Nederlands](apparaat-firmware.nl.md). If the two versions differ, the Dutch one applies.

**Agreement version 1 · draft.** If the firmware of a device follows these requirements, RESS finds it by itself and shows what it reports. Nothing has to be changed in RESS for that.

The agreement applies to any device that speaks MQTT: an ESP32, another microcontroller or a small computer. *Must* is required. *Should* is strong advice.

## 1. Who does what

- RESS decides. A device measures and reports. What a device reports does not control anything in RESS.
- A new device appears by itself in the list at *Settings > 9. External devices*. RESS only shows the values after an administrator has pressed *Link* there once.
- The link remains after a firmware update. New fields appear by themselves.
- Version 1 is for reporting and showing. Control from RESS is not included yet, see chapter 9.

## 2. Three levels, each with its own requirements

| Level | What | Encrypted (TLS) | Signed |
|---|---|---|---|
| 1. Report | RESS only shows the value | should; without it only behind a gateway | no |
| 2. Use | RESS calculates or decides with the value | must | must |
| 3. Control (later) | RESS sends commands | must | should; if the device cannot, RESS says so when it is switched on |

Why the difference: a forged value at level 1 only gives a wrong number on the screen. At levels 2 and 3 it can cost money or make a device behave wrongly.

### Through a gateway

A small device often cannot do TLS. A gateway, for example a small computer in the house, then takes over the connection with the GX device. The gateway announces the device and passes on the measurements. The device itself does not have to know this agreement: the gateway may convert its own messages.

- Between the gateway and the GX device all requirements of this document apply, including TLS.
- Between the device and the gateway it may be without TLS, at level 1 only. That connection stays within the home network, cannot be reached from the internet and has its own login per device.
- Every device behind the gateway keeps its own id and its own messages. In `info`, `via` holds the id of the gateway.
- The gateway sets `online` for itself on `robosoft/apparaat/<own id>/status`, with `offline` as its last will. If it drops out, RESS shows *gateway offline* for the devices behind it. If only the device drops out, it says *offline*. That way you can tell which of the two it is. The gateway does not need an `info` of its own.
- If the gateway no longer hears a device, it sets `offline` on the status of that device. It never repeats an old measurement as if it were new.
- It passes nothing from the GX device to the device, unless the administrator deliberately sets this up, and then only for reading.
- For level 2 the device itself signs. The gateway passes that message on unchanged.

Rights of a gateway on the GX device:

| Topic | Write | Read |
|---|---|---|
| `robosoft/apparaat/<own id>/status` | yes | no |
| `robosoft/apparaat/<id of a device behind it>/info`, `status`, `waarden` | yes | no |
| `N/...` (measurements of the GX device) | no | only what is needed |
| `R/...` (request for measurements) | only if reading requires it | no |
| `robosoft/ress/status` (state of RESS) | never | only if the administrator deliberately sets it up, see below |
| `W/...` and everything else, including the rest of `robosoft/` | never | no |

The broker of the GX device probably does not enforce these rights per topic. The gateway must therefore set them itself, with a fixed list and without `#` over everything.

**Reading the state of RESS.** A gateway may read `robosoft/ress/status` to pass on the state, for example over a radio. The following applies:

- Only this one topic, read only, and only if the administrator switches it on.
- The message contains more than is needed, such as whether a car is connected to the charger and what it is called. Only take the fields you use, and do not store or send the rest.
- If it leaves the home network, then only encrypted and only to known receivers. Pass on only fixed fields there: `heartbeat`, `aan`, `dess`, `modus`, `modusTekst`, `soc`, `minSoc`, `setpoint`, `volgende.titel`, `handmatig` and `waarschuwingen` (the count). Not `waarschuwingTekst`: that is free text, sometimes with an error message from another service.
- `heartbeat` is the time of the message in milliseconds. RESS sends it at least every 65 seconds. If it is older than 150 seconds, it is outdated.
- A field can be `null`. If RESS is off (`aan` is `false`), show only that. An answer to a question about the state is never a command to RESS.
- Fields may be added. Skip what you do not know.

With a Mosquitto bridge: set `notification_topic` to the bridge's own `status`. RESS reads the `1` and `0` that Mosquitto puts there as online and offline.

RESS does not supply a gateway.

## 3. Connecting

- MQTT 3.1.1 or 5, with retained messages and a last will.
- Directly to the broker of the GX device (Venus OS). If the security profile there is *Secured*, this goes through port 8883, with TLS and a password.
- With TLS the firmware *should* check the certificate of the GX device; a gateway *must*. The GX device uses a self-made certificate. Copy it once during setup, within the home network, and then trust only that one certificate (`bridge_cafile` in Mosquitto). Storing the SHA-256 fingerprint of the certificate is also fine; that often suits small devices better, and connecting by IP address. If only the name in the certificate does not match the address, the name check may be off (`bridge_insecure true`), as long as the certificate itself is pinned. After an update of Venus OS the certificate can change; copy it again then and do not switch off the check. If the firmware checks nothing, say so in its description: the connection is encrypted, but the device does not notice whether it is talking to the real GX device.
- Where possible give each device its own login that can be revoked. From version 3.80 Venus OS can pair with a separate code per device; this has not been tried with RESS yet.
- Address, login and Wi-Fi details *must* be configurable and are never fixed in shared source code.
- Make the user name configurable too and always send a name, even if only the password counts. An empty name *should not* be used.
- When the connection drops, the device *must* reconnect by itself, with pauses of at most 1 minute. The pauses *should* increase.

## 4. The identifier (id)

Each device has its own fixed id: 3 to 32 characters, only lower-case letters, digits and hyphens, starting with a letter or digit. It *must* stay the same after a restart or update. RESS recognises a device by its id, not by its name. Two devices may not have the same id. `altherma` is taken.

## 5. The three messages

| Topic | Retained | When |
|---|---|---|
| `robosoft/apparaat/<id>/info` | yes | on every connection, and as soon as the content changes |
| `robosoft/apparaat/<id>/status` | yes | `online` on every connection, `offline` as last will |
| `robosoft/apparaat/<id>/waarden` | **no** | every `interval` seconds |

All messages are UTF-8. `info` and `waarden` are JSON of at most 20,000 characters. `status` is just the word, without quotation marks. Use qos 1 for `info` and `status` if the firmware can.

An MQTT connection has only one last will. It *must* be on `status`.

One exception: a device with the function `auto-obd2` already has its last will on `robosoft/ress/auto/lezer`. RESS then derives *offline* from that. The device does set `online` on its own `status` on every connection.

RESS ignores a retained message with values, because there is no way to see how old it is.

### Info: who am I and what can I show

```json
{
  "v": 1,
  "naam": "Meterkast",
  "merk": "Eigen bouw",
  "firmware": "1.0.0",
  "interval": 30,
  "functies": [],
  "velden": [
    { "id": "temperatuur", "naam": "Temperatuur", "type": "getal", "eenheid": "°C", "dec": 1, "groep": "Klimaat", "hoofd": true },
    { "id": "ventilator", "naam": "Ventilator", "type": "aan", "groep": "Klimaat" },
    { "id": "deur", "naam": "Deur", "type": "keuze", "opties": { "open": "Open", "dicht": "Dicht" }, "groep": "Kast" },
    { "id": "laatstOpen", "naam": "Laatst open", "type": "tijd", "groep": "Kast" },
    { "id": "melding", "naam": "Melding", "type": "tekst", "groep": "Kast" }
  ]
}
```

| Key | Required | Meaning |
|---|---|---|
| `v` | yes | version of this agreement, now 1 |
| `naam` | yes | suggested name, at most 40 characters; the administrator can change it in RESS |
| `merk` | no | short description of the device, at most 60 characters |
| `firmware` | yes | version of the firmware, at most 20 characters |
| `interval` | yes | number of seconds between two measurements, 5 to 86400; should not be shorter than 10 |
| `functies` | no | see chapter 8 |
| `via` | with a gateway | id of the gateway, see chapter 2 |
| `velden` | yes | at most 60 fields, in the order in which RESS shows them |

### Fields

| Key | Required | Meaning |
|---|---|---|
| `id` | yes | starts with a lower-case letter, then letters and digits, at most 24 characters in total; never changes meaning |
| `naam` | yes | text on the screen, in Dutch, at most 40 characters |
| `type` | yes | see the next table |
| `eenheid` | no | unit, at most 8 characters, for example `°C`, `kW`, `%` |
| `dec` | no | number of decimals, 0 to 3; 1 if not given |
| `groep` | no | heading the field is placed under, at most 24 characters |
| `hoofd` | no | `true`: also visible when the card is collapsed; the first four count |
| `opties` | with `keuze` | at most 20 codes, each with the text RESS shows |
| `goed` | no | list of values for which nothing is wrong, with `aan`, `keuze` and `tekst`; see below |

| `type` | Value |
|---|---|
| `getal` | number, without quotation marks |
| `aan` | `true` or `false` |
| `keuze` | a code from `opties` |
| `tijd` | milliseconds since 1-1-1970 (UTC) |
| `tekst` | at most 60 characters |

With `goed` you turn a field into a warning, for example for a full filter or a fault. For any other value RESS shows the field in orange, also when the card is collapsed, with *attention* next to the device. `null` gives no warning. RESS only shows it and does nothing else with it.

- Filter dirty: `"type": "aan", "goed": [false]`
- Fault: `"type": "tekst", "goed": ["geen"]`

### Values

```json
{ "v": 1, "ts": 1798650000000, "w": { "temperatuur": 21.4, "ventilator": false, "deur": "dicht", "laatstOpen": 1798640000000, "melding": "Alles in orde" } }
```

- `w` contains the value for each field id. Send all fields every time.
- Unknown or failed to measure is `null`. Never send 0 or an old value as if it had just been measured.
- `ts` is the time of the measurement in milliseconds. Leave it out if the device has no reliable clock; RESS then uses the time of receipt.

### The minimum, for a small device

This is enough. `info` does not change and can be fixed text in the firmware. A clock, TLS and signing are not needed at level 1, see chapter 2.

```json
{"v":1,"naam":"MeshCore-repeater","firmware":"1.0","interval":60,"velden":[{"id":"temp","naam":"Temperatuur","type":"getal","eenheid":"°C"},{"id":"vocht","naam":"Vochtigheid","type":"getal","eenheid":"%"}]}
```

```json
{"v":1,"w":{"temp":21.4,"vocht":48.2}}
```

Together with `online` and `offline` on `status`, this is about 210 bytes for `info` and 40 bytes per measurement.

## 6. What RESS does with it

- If nothing arrives for three times the `interval` (and at least 2 minutes), RESS shows *outdated*, even if the status is online.
- If measurements arrive but every value is `null`, RESS shows *no values*.
- With `offline` the last values stay, with their time.
- RESS shows a value of the wrong type as *unknown*. It skips fields, keys and values that do not follow the agreement.
- RESS always shows text as plain text, never as HTML.
- RESS remembers at most 20 devices it has found; 10 can be linked.
- If you remove a device for good, send an empty retained message to `info` and `status`. After unlinking, it disappears from the list.

## 7. Safety and privacy

- *Never* put passwords, keys, a chassis number (VIN), address, location or account name in these messages. Anyone with access to the broker can read them.
- Only write under `robosoft/apparaat/<id>/` with your own id, or as a gateway with the ids of the devices behind it. Only a device with a function from chapter 8 may also write to that function's own topics, such as `robosoft/ress/auto/` for `auto-obd2`. Never write to the topics of the GX device itself (`W/...`).
- If RESS, the broker or the network fails, whatever is connected to the device *must* keep working safely.

## 8. Functions: when RESS also uses a value

Showing works for any device. If RESS also uses a value (level 2), this needs a function in RESS, with its own rules. The firmware names it in `functies`. An unknown name is allowed and does nothing.

| Function | What RESS does | Extra requirements |
|---|---|---|
| `auto-obd2` | use the battery level of the car for Smart charging | messages signed with a separate key, on their own topics (description to follow) |
| `warmtepomp` | only show, for now | use the fixed field ids below |

Fixed field ids for a heat pump. Leave out what the device does not know; adding your own fields is allowed.

| Group | Field ids |
|---|---|
| Bedrijf (operation) | `stand`, `tapwater` (keuze), `compressor` (getal, rps), `pomp`, `ontdooien`, `stil`, `bijverwarming` (aan) |
| Temperaturen (temperatures) | `aanvoer`, `retour`, `boiler`, `binnen`, `buiten`, `aanvoerDoel`, `boilerDoel` (getal, °C) |
| Water | `doorstroming` (getal, l/min), `waterdruk` (getal, bar) |
| Energie (energy) | `warmte`, `stroom` (getal, kW), `cop` (getal), `warmteVerwarmen`, `warmteWater`, `warmteKoelen`, `stroomVerwarmen`, `stroomWater`, `stroomKoelen` (getal, kWh today), `starts` (getal, today) |
| Storing (fault) | `foutBuiten`, `foutBinnen` (tekst) |

`stand` is what the indoor unit does: the codes are `uit`, `verwarmen`, `koelen`, `water`, `verwarmenWater` and `koelenWater`. `tapwater` is the position of the three-way valve: `water` or `ruimte`. For both, put the text for the screen in `opties`. `bijverwarming` is on when one of the electric heating steps is on; the element in the tank does not count. If there is no fault, send `geen` in the fault fields, and add `"goed": ["geen"]`.

For an estimate, put *(geschat)* in the `naam`, so that nobody takes it for a measurement.

## 9. Later: control

This is not in version 1. The topics `robosoft/apparaat/<id>/zet` and `robosoft/apparaat/<id>/antwoord` are reserved for it. Principles:

- RESS decides, the device guards. Control is a separate permission per function, apart from linking.
- Every control function has a minimum, a maximum and a time limit in the device itself. Without a new command the device returns to its own regulation.
- A control function has a minimum and maximum, or a list of allowed choices. A command without a value, such as resetting a filter, is also possible; it has no time limit, and RESS never gives it by itself.
- RESS marks a function without a time limit as such and does not use it by itself.
- RESS also has its own limits, which only the administrator fills in.
- Commands are never retained. A command only counts as carried out when the device reports the new value.
- Signed commands have an id and a time and are valid for 30 seconds. A device without a reliable clock refuses them, but still falls back to its own regulation.

## 10. Versions

- New, optional keys can be added without a new version. RESS and the firmware skip what they do not know.
- If the meaning of something changes or something becomes required, `v` goes up. RESS then keeps supporting version 1.
- If a device reports a higher version than RESS knows, RESS shows that it needs a newer version of RESS.

## 11. Existing firmware

The best way is for firmware to announce itself according to this agreement. If that is not possible, a translation in RESS is needed. There is one for the standard version of ESPAltherma (base topic `robosoft/altherma`), so that works without changes.

RESS version 1 does not read MQTT Discovery from Home Assistant, as used by ESPHome and Tasmota. It can be added later as a second way to announce a device.

## 12. Checking

1. Switch the device on. Within a minute it is listed at *Link a device*, with the right name and the right number of values.
2. Press *Link*. After one interval all values are on the screen, with their unit.
3. Cut the power of the device. RESS shows *offline*.
4. Connect it again. RESS shows *online*, without linking again.
5. Restart the GX device. The device reconnects by itself and sends `info` and `status` once more.
