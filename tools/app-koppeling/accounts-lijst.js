// Accountlijst voor de app (retained): naam, rol (beheerder/gebruiker/gast), actief, laatst gebruikt, open aanvragen; geen pincodes.
// Wordt verstuurd bij de start en bij elke wijziging in de toegangsmodule (zie Bij start).
const T = global.get("ressToegang");
if (!T) { node.status({ fill: "grey", shape: "ring", text: "toegangsmodule niet geïnstalleerd" }); return null; }
const s = T.status();
node.status({ fill: "green", shape: "dot", text: `${s.accounts} account(s)${s.openAanvragen ? ", " + s.openAanvragen + " aanvraag/aanvragen" : ""}, gasten ${s.gast ? "aan" : "uit"}` });
return { topic: "robosoft/ress/accounts/lijst", retain: true,
         payload: { accounts: T.lijst(), aanvragen: typeof T.aanvragen === "function" ? T.aanvragen() : [], aanvragenToestaan: !!s.aanvragen,
                    vergeten: typeof T.vergeten === "function" ? T.vergeten() : [], herstel: typeof T.appHerstel === "function",   // Pincode vergeten (build 76)
                    gast: s.gast, toegang: s.hoofd, pincode: s.pincode, auth: s.auth, rollen: T.rollen || ["beheerder", "gast"], ts: Date.now() } };
