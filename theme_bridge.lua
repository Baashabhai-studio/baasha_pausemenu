-- FILE: theme_bridge.lua
-- Baasha Studio
-- Optional baasha_theme support (copy of baasha_theme/apply.lua). Does nothing when baasha_theme is not running.
do
    local function send(theme)
        if type(theme) == 'table' then
            SendNUIMessage({ action = 'bbTheme', theme = theme })
        end
    end

    RegisterNUICallback('bbThemeReady', function(_, callback)
        callback({ ok = true })
        send(GlobalState.bbTheme)
    end)

    AddStateBagChangeHandler('bbTheme', 'global', function(_, _, value)
        send(value)
    end)
end
