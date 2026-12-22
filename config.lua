-- FILE: config.lua
-- Everything the owner may want to change without touching the NUI.

Config = {}

-- Your server's name, shown on the menu. (If baasha_theme runs, its server name is used.)
Config.ServerName = 'My City RP'

-- Discord invite shown in the Discord popup (the page also has this as its
-- offline fallback, so the popup still works if this resource is down).
Config.Discord = 'discord.gg/yourinvite'

-- Rules returned to the page; the page renders { title, text } items.
Config.Rules = {
    {
        title = 'Respect Everyone',
        text = 'Treat every citizen with respect. No harassment, racism, threats or toxicity in voice or text chat. Staff decisions are final.'
    },
    {
        title = 'Stay In Character',
        text = 'You are your character at all times. No metagaming, powergaming, fail roleplay or breaking immersion to talk about real life.'
    },
    {
        title = 'Value Your Life',
        text = 'Fear for your character life. No RDM, VDM, combat logging or drive-bys without a valid roleplay reason.'
    },
    {
        title = 'Criminal Roleplay',
        text = 'Robberies need at least 2 police officers online. No random crime sprees in safe zones, hospitals or police stations.'
    },
    {
        title = 'Report, Do Not Retaliate',
        text = 'Record rule breaks and report them to staff in the Discord. Never take revenge with in-game actions.'
    }
}

-- On-duty jobs counted as police / EMS in the status bar. A job also counts when its
-- QBCore job type is 'leo' (police) or 'ems'. Names match as a substring, any case.
Config.PoliceJobs = { 'police', 'sheriff', 'trooper', 'swat', 'ranger', 'vp_pd' }
Config.EmsJobs = { 'ambulance', 'ems', 'doctor', 'fire' }

-- ESC (and P) opens this menu instead of the GTA pause menu once the character is
-- loaded. The GTA menu is still reachable from the Map / Settings buttons.
Config.UseEsc = true

-- Extra key for the menu ('' = none). F1 is the qb-radialmenu key on most QBCore servers.
Config.OpenKey = ''

-- Blur the game behind the menu.
Config.Blur = true

-- Command run by the "HUD Settings" button ('' = just close the menu).
Config.HudCommand = 'hudmenu'

-- Kick message when the player presses "Yes, disconnect".
Config.DisconnectReason = 'You left the city. See you soon!'

-- Big heading and the line under it.
Config.Headline = 'Take a breather.'
Config.Subline = 'Your story continues when you return.'

-- Server updates. The first one shows on the Overview page, all of them under Community.
Config.News = {
    { title = 'Welcome to the city', text = 'New here? Check the rules and join our Discord.' },
}

-- Shown on the Keybinds page. Players who changed a key in GTA settings keep their own key.
Config.Keybinds = {
    { key = 'ESC', label = 'Pause menu' },
    { key = 'TAB', label = 'Inventory' },
    { key = 'M', label = 'Phone' },
    { key = 'F1', label = 'Radial menu' },
    { key = 'F4', label = 'Emote menu' },
    { key = 'I', label = 'HUD settings' },
    { key = 'L', label = 'Lock or unlock vehicle' },
    { key = 'B', label = 'Seatbelt' },
    { key = 'Y', label = 'Cruise control' },
}
