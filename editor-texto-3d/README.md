# SagittaLab - Editor de texto 3D

Editor estático, em português, inspirado em títulos de jogos, thumbnails de vídeos e letreiros com degradê e profundidade.

## Executar

Abra `index.html` em um navegador moderno. Não há necessidade de instalar Node.js, executar npm ou gerar uma build.

O editor utiliza Canvas 2D e processa o texto e a imagem no próprio navegador. As fontes Fredoka, Lilita One e Baloo 2 são carregadas opcionalmente pelo Google Fonts; quando não há conexão, o editor utiliza fontes do sistema. As fontes locais Doncinho Comics, Sagitta Cartoon e Andy estão disponíveis no seletor e não dependem da internet. Também é possível importar uma fonte TTF, OTF, WOFF ou WOFF2 licenciada.

## Recursos

- Texto multilinha, acentos, cedilha, letras maiúsculas ou minúsculas.
- Família tipográfica, peso, tamanho, espaçamento de caracteres e linhas, alinhamento.
- Rotação global, curva circular nos dois sentidos, rotação individual e escala horizontal/vertical.
- Degradê de três cores com controle de ângulo e posição intermediária ou cor sólida.
- Arredondamento, contorno, volume extrudado, cor e direção da profundidade, brilho de borda e sombra.
- Seis estilos iniciais, fundo sólido/transparente, tamanho de tela, zoom e ajuste à tela.
- Desfazer e refazer, salvamento local automático dos ajustes.
- Salvar e abrir projeto JSON, incluindo fonte importada no projeto quando selecionada.
- PNG, WebP e JPG; resoluções 1× a 4×; corte automático com margem ajustável.

O navegador pode não oferecer exportação WebP em algumas versões. PNG é o formato recomendado para transparência. JPG não suporta transparência.
O texto é ajustado automaticamente para caber na área configurada. A exportação tem limites de 8192 px por lado e 33,5 milhões de pixels para evitar travamentos.
Fontes importadas manualmente não são mantidas no autosave; salve um projeto JSON para preservá-las. Doncinho Comics, Sagitta Cartoon e Andy são fontes integradas e persistem por seleção.
A renderização pode variar entre sistemas pelo uso das fontes alternativas.

## Publicar no GitHub Pages

1. Crie um repositório no GitHub (ex.: `gerador-texto`).
2. Envie `index.html`, `style.css`, `app.js`, `favicon.ico`, `favicon.png`, `.nojekyll` e a pasta `fonts/` para a raiz da branch `main`. Antes de publicar, confirme a licença de redistribuição e uso web da Andy.
3. Em **Settings > Pages**, selecione **Deploy from a branch**.
4. Selecione a branch `main` e a pasta `/ (root)`. Salve.
5. Após a publicação, abra a URL mostrada em GitHub Pages.

Todos os arquivos são referenciados por caminhos relativos.

## Validação inicial

Testado no Microsoft Edge (modo headless): controles, acentuação, curva, múltiplas linhas, PNG com transparência/fundo sólido, rotação e escala, presets e desfazer, diálogo de exportação e limites de configurações importadas. As fontes remotas não puderam ser verificadas no ambiente de desenvolvimento sem rede.

## Renderizador por camadas (v2)

- A face usa uma máscara da tipografia original. A suavização dos cantos é limitada à máscara, portanto não preenche os recortes internos nem os espaços entre os traços das letras.
- O contorno é calculado como a união das seções do volume e desenhado antes da extrusão. Não existe um segundo contorno entre a face e o 3D.
- A extrusão possui sombreado ajustável. Brilho e sombra interna usam máscaras direcionais, sem aumentar a silhueta.
- O estilo Dourado restaura os ajustes de volume, luz e contorno preservando o texto e sua transformação. Para recuperar todos os valores de referência, use Restaurar.
- Validação v2 no Edge: preservação de áreas vazias com suavização máxima, ausência de contorno entre face e volume, iluminação interna limitada à máscara, acentos, curva, PNG transparente em 2× e renderização em 4×, fundo sólido, persistência dos parâmetros e atualização do preset. Foram usados os tipos locais alternativos, pois as fontes web não estavam disponíveis no ambiente de teste.

## Cores e navegação na prévia

- Clique na amostra de qualquer cor para abrir o editor HSV, com opacidade de 0 a 100%. Digite também um código HEX ou HEXA (por exemplo, #FF880080 para laranja com aproximadamente 50% de opacidade). As cores antigas de seis dígitos permanecem compatíveis com projetos salvos.
- Navegue na prévia com o scroll do mouse (zoom no ponto do cursor), arraste com o botão esquerdo ou do meio e dê dois cliques para ajustar à tela. Essas ações não modificam o texto ou a resolução exportada.
- O contorno é composto fora da união do volume e preserva os recortes e concavidades das letras. A face, o volume, o contorno e a sombra são compostos separadamente para que as opacidades tenham efeito real.
- Doncinho Comics v3: G inspirado no desenho da Sagitta Cartoon, com abertura entre os terminais. As versões anteriores estão em `font-backups/`.

## Contorno e conta-gotas

- O contorno contínuo preserva as bordas de letras com concavidades abertas, como N, H e M. A expansão do contorno segue a própria silhueta do volume, sem máscaras de envoltória convexa.
- O botão Conta-gotas no seletor de cores usa a seleção nativa de pixels da tela no Chrome/Edge quando disponível. No Firefox, autorize a captura de uma tela ou janela e clique na prévia capturada; a captura é interrompida imediatamente após obter um único quadro. Nenhuma imagem ou pixel é enviado pela rede. A cor é aplicada ao controle ativo, mantendo sua opacidade.
- A seleção da tela depende dos recursos e permissões do navegador; use HTTPS ou um contexto local aceito pelo navegador.

- O contorno interno é calculado sobre a geometria do volume 3D final, inclusive após extrusão e rotação. A espessura interna e externa é uniforme; um vazado pequeno pode fechar visualmente quando a largura configurada excede o espaço disponível.

## Contorno uniforme e brilho refinado

- O contorno usa uma expansão por distância euclidiana da máscara do volume 3D, com a mesma espessura interna e externa. Não há mais redução automática em vazados estreitos: eles podem ser preenchidos pela cor do contorno, sem alterar a face da fonte.
- O brilho combina uma transição superior difusa, um filete superior mais nítido e um reflexo inferior quente, sempre dentro da face da letra.

## Exportação de alta resolução

- A máscara é rasterizada diretamente no tamanho real da fonte e recebe suavização subpixel, em vez de limitar o resultado aos pixels antigos.
- Exportações 2× a 4× são renderizadas em blocos sobrepostos com densidade intermediária 2× e reduzidas para a resolução escolhida. Os blocos não alteram o tamanho do arquivo; em ajustes extremos de efeitos, o renderizador usa a rasterização direta melhorada para respeitar os limites de memória.
- PNG é recomendado para preservar as cores e a transparência sem perdas. WebP usa a qualidade máxima disponível no navegador.

## Pesos legíveis da Doncinho Comics

- A fonte original é naturalmente gorda. O editor usa sua face 400 real em todos os pesos e aplica Negrito/Extra bold de forma controlada sobre a máscara, em vez do negrito sintético do navegador.
- As regiões de recortes de A, B, E, F, G, P, R, S, 4, 5 e outras letras recebem uma abertura progressiva, mantendo as curvas e o peso exterior. A suavização, extrusão, contorno contínuo e exportação usam a mesma máscara corrigida.
- A correção é específica da Doncinho Comics no editor; os arquivos de fonte originais e o comportamento das outras fontes permanecem inalterados.

## Estilos personalizados e onda

- Em **Meus estilos**, digite um nome e salve as configurações atuais. Os estilos ficam no armazenamento local do navegador e podem ser aplicados, atualizados, renomeados ou excluídos. Preservam o texto e as dimensões da tela; incluem fonte, aparência, fundo e transformações. Fontes importadas são incorporadas ao estilo se houver espaço no armazenamento. Limpar os dados do navegador remove os estilos.
- Em Transformação, a onda tem amplitude (0 desativa), número de ciclos e fase ajustáveis, além da opção de girar as letras pela tangente. Pode ser combinada com a curva e é aplicada igualmente à prévia, ao recorte e à exportação. Projetos antigos abrem sem onda; projetos novos salvam seus parâmetros.

## Desempenho da prévia

- Durante ajustes, a prévia usa uma resolução de trabalho adaptativa e agrupa eventos rápidos; após uma pausa, refina a imagem automaticamente conforme o zoom e o tamanho da área visível.
- As máscaras dos caracteres são reutilizadas em memória (cache limitado), inclusive ao mudar cores, contorno, brilho e volume. Trocar ou carregar fontes invalida o cache.
- A resolução lógica do documento e a renderização de exportação permanecem inalteradas.
