# Exportar o catálogo de uma versão do Terraria

Use o exportador no Windows com o Terraria instalado e o Microsoft XNA Framework 4.0 do jogo. Ele lê os arquivos locais, sem abrir o jogo. A versão e os nomes vêm do executável escolhido e os sprites vêm da pasta `Content\Images` ao lado dele.

No PowerShell, a partir da pasta `terraria-inventory`, rode o comando abaixo com o caminho da sua instalação e uma pasta de saída que ainda não exista.

```powershell
.\tools\Exportar-Catalogo.ps1 `
    -Terraria 'D:\SteamLibrary\steamapps\common\Terraria\TerrariaServer.exe' `
    -Saida "$env:TEMP\terraria-catalogo-1.4.6.2"
```

O pacote inclui `items.json` com IDs e nomes em português e inglês e `sprites\Item_<id>.png` com as imagens dos itens. O exportador usa inglês como alternativa para traduções ausentes. Alguns IDs presentes nos nomes do jogo não têm textura própria no diretório de imagens.

Você também pode indicar a pasta do jogo para usar `Terraria.exe`. Se o cliente estiver modificado ou em uma versão diferente, use o `TerrariaServer.exe` da mesma instalação atualizada. Este fluxo cobre os itens do Terraria base e usa o mesmo formato de catálogo que o site já lê.

Para aplicar os arquivos ao site local no mesmo comando, acrescente `-AtualizarSite`. Isso substitui o catálogo e copia os sprites gerados para o site. Sem essa opção, você pode conferir o pacote antes de aplicar as mudanças. Em uma nova versão, basta repetir o comando com uma nova pasta de saída.
