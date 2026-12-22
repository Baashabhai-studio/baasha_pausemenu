-- FILE: fxmanifest.lua
fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'baasha_pausemenu'
description 'Baasha Studio - royal gold pause menu (NUI)'
author 'Baasha Studio'
version '2.0.1'

shared_script 'config.lua'

client_script 'client.lua'
server_script 'server.lua'

ui_page 'html/index.html'

files {
    'html/index.html',
    'html/style.css',
    'html/script.js',
    'html/img/logo.png',
    'html/img/map.webp'
}

client_script 'theme_bridge.lua'
