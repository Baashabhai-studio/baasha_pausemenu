-- Baasha Studio - pause menu, client side.
-- NUI contract (kept exactly as the page expects):
--   NUI -> resume | map | settings | hudsettings | rules | discord | disconnect
--   Lua -> { action = 'open', data = {...} } | { action = 'serverInfo', server = {...} } | { action = 'close' }

local menuOpen = false
local lastCloseTime = 0
local QBCore = nil
local ESX = nil

local lastStats = { players = 0, maxPlayers = 0, police = 0, ems = 0 }
local lastPlaytime = '--'
local headshotId = nil

-- ---------------------------------------------------------------- framework
CreateThread(function()
    Wait(500)

    -- Qbox: use qbx_core directly (same PlayerData shape as QBCore).
    if GetResourceState('qbx_core') == 'started' then
        QBCore = { Functions = { GetPlayerData = function() return exports.qbx_core:GetPlayerData() end } }
    end

    if not QBCore and GetResourceState('qb-core') == 'started' then
        local ok, core = pcall(function()
            return exports['qb-core']:GetCoreObject()
        end)
        if ok and core then
            QBCore = core
        end
    end

    if not QBCore and GetResourceState('es_extended') == 'started' then
        local ok, core = pcall(function()
            return exports['es_extended']:getSharedObject()
        end)
        if ok and core then
            ESX = core
        end
    end
end)

local function isLoggedIn()
    if LocalPlayer.state.isLoggedIn then
        return true
    end
    if ESX then
        local ok, loaded = pcall(function() return ESX.IsPlayerLoaded() end)
        return ok and loaded == true
    end
    return false
end

-- ------------------------------------------------------------------- blur
local function blurIn()
    if Config.Blur then
        TriggerScreenblurFadeIn(300)
    end
end

local function blurOut(ms)
    if Config.Blur then
        TriggerScreenblurFadeOut(ms or 300)
    end
end

-- ------------------------------------------------------------------- stats
local function requestStats()
    TriggerServerEvent('baasha_pausemenu:requestStats')
end

RegisterNetEvent('baasha_pausemenu:serverStats', function(stats)
    if type(stats) ~= 'table' then
        return
    end

    lastStats = {
        players = tonumber(stats.players) or 0,
        maxPlayers = tonumber(stats.maxPlayers) or 0,
        police = tonumber(stats.police) or 0,
        ems = tonumber(stats.ems) or 0
    }

    if type(stats.playtime) == 'string' then
        lastPlaytime = stats.playtime
    end

    if menuOpen then
        SendNUIMessage({ action = 'serverInfo', server = lastStats })
    end
end)

CreateThread(function()
    local ticks = 0
    while true do
        Wait(15000)
        ticks = ticks + 1
        -- every minute while playing, so playtime keeps counting with the menu closed
        if menuOpen or (ticks % 4 == 0 and isLoggedIn()) then
            requestStats()
        end
    end
end)

-- -------------------------------------------------------------- player data
local function gradeLabel(job)
    if not job then
        return '--'
    end
    if type(job.grade) == 'table' then
        return job.grade.name or tostring(job.grade.level or '--')
    end
    return job.grade_label or '--'
end

local function safeMoney(value)
    local number = tonumber(value)
    if number and number > -1 then
        return math.floor(number)
    end
    return 0
end

local function currentPlace(coords)
    local streetHash = GetStreetNameAtCoord(coords.x, coords.y, coords.z)
    local street = streetHash and GetStreetNameFromHashKey(streetHash) or ''
    if street ~= '' then
        return street
    end
    return GetLabelText(GetNameOfZone(coords.x, coords.y, coords.z))
end

-- The game draws the face and hands back a texture name the page can load. Empty = initials.
local function getMugshot()
    if headshotId then
        UnregisterPedheadshot(headshotId)
        headshotId = nil
    end

    -- the transparent headshot fails on some game builds: then try the normal one
    for _, register in ipairs({ RegisterPedheadshotTransparent, RegisterPedheadshot }) do
        local handle = register(PlayerPedId())
        local deadline = GetGameTimer() + 2000
        while not IsPedheadshotReady(handle) and GetGameTimer() < deadline do
            Wait(0)
        end

        if IsPedheadshotReady(handle) and IsPedheadshotValid(handle) then
            headshotId = handle
            local txd = GetPedheadshotTxdString(handle)
            return ('https://nui-img/%s/%s'):format(txd, txd)
        end

        UnregisterPedheadshot(handle)
    end
    return ''
end

local function buildPlayerData()
    local coords = GetEntityCoords(PlayerPedId())
    local data = {
        name = '--',
        citizenid = '--',
        phone = '--',
        serverId = GetPlayerServerId(PlayerId()),
        jobLabel = '--',
        jobGrade = '--',
        jobOnDuty = false,
        gangLabel = 'none',
        showGang = false,
        cash = 0,
        bank = 0,
        gameHour = GetClockHours(),
        gameMinute = GetClockMinutes(),
        server = lastStats,
        location = currentPlace(coords),
        x = coords.x,
        y = coords.y,
        playtime = lastPlaytime,
        headline = Config.Headline,
        subline = Config.Subline,
        news = Config.News or {},
        keybinds = Config.Keybinds or {}
    }

    if QBCore then
        local ok, qb = pcall(function() return QBCore.Functions.GetPlayerData() end)
        if ok and type(qb) == 'table' and qb.charinfo then
            local charinfo = qb.charinfo
            local fullName = ((charinfo.firstname or '') .. ' ' .. (charinfo.lastname or '')):gsub('^%s+', ''):gsub('%s+$', '')
            if fullName ~= '' then
                data.name = fullName
            end
            data.citizenid = qb.citizenid or data.citizenid
            data.phone = charinfo.phone or data.phone

            local job = qb.job or {}
            if job.label and job.label ~= '' then
                data.jobLabel = job.label
            end
            data.jobGrade = gradeLabel(job)
            data.jobOnDuty = job.onduty == true

            local gang = qb.gang or {}
            if gang.name and gang.name ~= '' and string.lower(gang.name) ~= 'none' then
                data.gangLabel = gang.label or gang.name
                data.showGang = true
            end

            local money = qb.money or {}
            data.cash = safeMoney(money.cash)
            data.bank = safeMoney(money.bank)
        end
        return data
    end

    if ESX then
        local ok, esx = pcall(function() return ESX.GetPlayerData() end)
        if ok and type(esx) == 'table' then
            if esx.firstName or esx.lastName then
                data.name = ((esx.firstName or '') .. ' ' .. (esx.lastName or '')):gsub('^%s+', ''):gsub('%s+$', '')
            end
            data.citizenid = esx.identifier and string.sub(esx.identifier, -8) or data.citizenid

            local job = esx.job or {}
            if job.label and job.label ~= '' then
                data.jobLabel = job.label
            end
            data.jobGrade = job.grade_label or gradeLabel(job)
            data.jobOnDuty = job.onDuty == true or job.onduty == true

            for _, account in pairs(esx.accounts or {}) do
                if account.name == 'money' then
                    data.cash = safeMoney(account.money)
                elseif account.name == 'bank' then
                    data.bank = safeMoney(account.money)
                end
            end
        end
    end

    return data
end

-- --------------------------------------------------------------- open/close
local function closeMenu()
    if not menuOpen then
        return
    end
    menuOpen = false
    SetNuiFocus(false, false)
    SendNUIMessage({ action = 'close' })
    blurOut()
    lastCloseTime = GetGameTimer()
end

local function openMenu()
    if menuOpen or IsPauseMenuActive() or IsNuiFocused() then
        return
    end

    menuOpen = true
    requestStats()

    local ok, data = pcall(buildPlayerData)
    if not ok or type(data) ~= 'table' then
        data = {}
    end

    local mugshotOk, mugshot = pcall(getMugshot)
    data.mugshot = mugshotOk and mugshot or ''

    if not menuOpen then
        return
    end

    if GetResourceState('baasha_theme') ~= 'started' then
        data.serverName = Config.ServerName
    end

    SendNUIMessage({ action = 'open', data = data })
    SetNuiFocus(true, true)
    blurIn()
end

-- ESC / P take-over: only when logged in, outside the GTA menu and with no script camera
-- (character select, clothing shops and MDT cameras keep their normal ESC).
CreateThread(function()
    while true do
        if Config.UseEsc and isLoggedIn() and not IsPauseMenuActive() and GetRenderingCam() == -1 then
            Wait(0)
            DisableControlAction(0, 199, true)
            DisableControlAction(0, 200, true)

            if IsDisabledControlJustReleased(0, 199) or IsDisabledControlJustReleased(0, 200) then
                if not menuOpen and not IsNuiFocused() and GetGameTimer() - lastCloseTime > 300 then
                    openMenu()
                end
            end
        else
            Wait(250)
        end
    end
end)

-- ---------------------------------------------------------------- NUI calls
RegisterNUICallback('resume', function(_, cb)
    closeMenu()
    cb('ok')
end)

RegisterNUICallback('map', function(_, cb)
    closeMenu()
    cb('ok')
    CreateThread(function()
        Wait(100)
        ActivateFrontendMenu(GetHashKey('FE_MENU_VERSION_MP_PAUSE'), false, -1)
        Wait(150)
        PauseMenuceptionGoDeeper(0)
    end)
end)

RegisterNUICallback('settings', function(_, cb)
    closeMenu()
    cb('ok')
    CreateThread(function()
        Wait(100)
        ActivateFrontendMenu(GetHashKey('FE_MENU_VERSION_LANDING_MENU'), false, -1)
    end)
end)

RegisterNUICallback('hudsettings', function(_, cb)
    closeMenu()
    cb('ok')
    if Config.HudCommand and Config.HudCommand ~= '' then
        CreateThread(function()
            Wait(100)
            ExecuteCommand(Config.HudCommand)
        end)
    end
end)

RegisterNUICallback('rules', function(_, cb)
    cb(Config.Rules or {})
end)

RegisterNUICallback('discord', function(_, cb)
    cb(Config.Discord or '')
end)

RegisterNUICallback('disconnect', function(_, cb)
    closeMenu()
    cb('ok')
    TriggerServerEvent('baasha_pausemenu:disconnect')
end)

-- ------------------------------------------------------------------- open it
RegisterCommand('pausemenu', function()
    openMenu()
end, false)

if Config.OpenKey and Config.OpenKey ~= '' then
    RegisterKeyMapping('pausemenu', 'Pause Menu', 'keyboard', Config.OpenKey)
end

exports('open', openMenu)
exports('close', closeMenu)
-- used by the showcase video tool: switch the open menu to a page (overview, map, character, keybinds, rules, community, settings)
exports('demoTab', function(tab)
    if menuOpen then
        SetNuiFocus(false, false) -- no mouse cursor in the video
        SendNUIMessage({ action = 'demoTab', tab = tab })
    end
end)
exports('isOpen', function()
    return menuOpen
end)

AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() then
        SetNuiFocus(false, false)
        blurOut(0)
        if headshotId then
            UnregisterPedheadshot(headshotId)
        end
    end
end)
