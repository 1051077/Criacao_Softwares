# Sete Raios Terapias Holísticas — v2.0 premium

Redesenho do site com o mesmo conteúdo da versão publicada (textos, fotos, links, formulário e planilha de mensagens), com nova apresentação: cena 3D em tempo real (cristal de quartzo e sete raios de luz) que acompanha a rolagem.

## Arquivos
- `index.html`, `style.css` — estrutura e estilo.
- `app.js` — menu, animações de entrada e leitura das Mensagens de Luz.
- `sheets-feed.js` — leitura da planilha Google (idêntico ao site atual).
- `scene.js` — cena WebGL (three.js 0.169, em `assets/vendor/`, licença MIT).
- `assets/fonts/` — Fraunces e Figtree (licença OFL), servidas localmente.
- `assets/img/`, `social/` — imagens do site atual; o logotipo foi convertido de PNG 2,1 MB para WebP.

## Rodar localmente
```
python3 -m http.server 8765
```
Abrir `http://localhost:8765/`. Precisa de servidor HTTP (módulos ES não carregam via `file://`).

## Publicar
É um site estático: basta enviar a pasta inteira no lugar dos arquivos atuais. Nenhum passo de build.

## Comportamento sem WebGL
Se o navegador não tiver WebGL, a página mostra fundo em degradê e o logotipo no topo; todo o conteúdo continua acessível. Com `prefers-reduced-motion`, a cena fica estática.
