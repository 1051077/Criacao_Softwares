# Sete Raios Terapias Holísticas — v2.2 pulso

Redesenho do site com o mesmo conteúdo da versão publicada (textos, fotos, links, formulário e planilha de mensagens), com nova apresentação: cena 3D em tempo real (cristal de quartzo e sete raios de luz) que acompanha a rolagem.

## Novidades da v2.2 (sobre a v2.1)
- Respiração de luz: o brilho interno do cristal sobe e desce em ciclos de 5,2 s; a cada ciclo uma onda percorre os sete raios. O botão do agendamento pulsa no mesmo ritmo. Desligado com `prefers-reduced-motion`.

## Novidades da v2.1 (sobre a v2.0)
- Cristal arrastável (gira com inércia) e pulso de luz ao clicar; os raios acompanham o ponteiro.
- Barra de progresso, destaque da seção ativa no menu e navegação lateral por pontos.
- Seções numeradas (01 a 06) com os nomes já usados no menu.
- Serviços: filtro por grupo e seleção de terapias, com link de WhatsApp montado a partir da seleção.
- Fotos e panfleto abrem em visualizador ampliado (setas do teclado, Esc).
- Perguntas frequentes: uma aberta por vez, com animação onde o navegador suporta.
- Textos de interface novos: "Arraste o cristal para girar · clique para iluminar", rótulos do filtro, "Toque nas terapias de seu interesse para perguntar sobre elas pelo WhatsApp." e o contador de seleção.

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
