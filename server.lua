-- Baasha Studio - pause menu, server side (live stats + disconnect).

local QBCore = nil
local ESX = nil
local lastCall = {}
local lastSeen = {}

CreateThread(function()
    Wait(500)

    -- Qbox: use qbx_core directly.
    if GetResourceState('qbx_core') == 'started' then
        QBCore = { Functions = { GetQBPlayers = function() return exports.qbx_core:GetQBPlayers() end } }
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

local function isJobInList(jobName, list)
    if not jobName or type(list) ~= 'table' then
        return false
    end
    local needle = string.lower(jobName)
    for _, entry in ipairs(list) do
        if string.find(needle, string.lower(entry), 1, true) then
            return true
        end
    end
    return false
end

local function countDutyJobs()
    local police, ems = 0, 0

    if QBCore then
        for _, player in pairs(QBCore.Functions.GetQBPlayers() or {}) do
            local job = player.PlayerData and player.PlayerData.job
            if job and job.onduty then
                if job.type == 'leo' or isJobInList(job.name, Config.PoliceJobs) then
                    police = police + 1
                elseif job.type == 'ems' or isJobInList(job.name, Config.EmsJobs) then
                    ems = ems + 1
                end
            end
        end
    elseif ESX then
        for _, player in pairs(ESX.GetExtendedPlayers() or {}) do
            local job = player and player.job
            if job and job.onDuty ~= false then
                if isJobInList(job.name, Config.PoliceJobs) then
                    police = police + 1
                elseif isJobInList(job.name, Config.EmsJobs) then
                    ems = ems + 1
                end
            end
        end
    end

    return police, ems
end

-- Seconds played, saved per license. Each stats request adds the time since the last one,
-- so a crash loses a minute at most. Counting starts when this version is installed.
local function addPlaytime(src)
    local license = GetPlayerIdentifierByType(src, 'license')
    if not license then
        return nil
    end

    local key = 'playtime:' .. license
    local total = GetResourceKvpInt(key) or 0
    local now = os.time()
    if lastSeen[src] then
        total = total + math.min(now - lastSeen[src], 180)
        SetResourceKvpInt(key, total)
    end
    lastSeen[src] = now
    return total
end

local function formatPlaytime(seconds)
    if not seconds then
        return '--'
    end
    if seconds >= 3600 then
        return ('%d HRS'):format(math.floor(seconds / 3600))
    end
    return ('%d MIN'):format(math.floor(seconds / 60))
end

local function buildStats()
    local ok, police, ems = pcall(countDutyJobs)
    if not ok then
        police, ems = 0, 0
    end

    return {
        players = #GetPlayers(),
        maxPlayers = GetConvarInt('sv_maxclients', 32),
        police = police,
        ems = ems
    }
end

RegisterNetEvent('baasha_pausemenu:requestStats', function()
    local src = source
    local now = os.time()
    if lastCall[src] and now - lastCall[src] < 2 then
        return
    end
    lastCall[src] = now
    local stats = buildStats()
    stats.playtime = formatPlaytime(addPlaytime(src))
    TriggerClientEvent('baasha_pausemenu:serverStats', src, stats)
end)

RegisterNetEvent('baasha_pausemenu:disconnect', function()
    DropPlayer(source, Config.DisconnectReason or 'You left the city.')
end)

AddEventHandler('playerDropped', function()
    lastCall[source] = nil
    lastSeen[source] = nil
end)
