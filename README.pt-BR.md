# App File Icons

[English](README.md) | **Português**

Extensão para o GNOME que mostra cada arquivo como uma folha com o ícone do
aplicativo que o abre por padrão, como no Windows.

- Compactados (zip, rar, 7z...) mantêm o ícone do sistema.
- Textos abertos no editor padrão usam o logo da linguagem, se houver, ou o
  ícone do sistema.
- Usa a folha do seu próprio tema de ícones.
- Atualiza sozinha ao trocar o aplicativo padrão, instalar apps ou mudar de tema.
- Tamanho do logo ajustável nas preferências.
- Ao desativar, restaura o tema de ícones e as miniaturas.
- Em inglês e português do Brasil, conforme o idioma do sistema.

## Instalação

Baixe o `app-file-icons.shell-extension.zip` em *Releases* e rode:

```bash
gnome-extensions install --force app-file-icons.shell-extension.zip
```

Saia da sessão, entre de novo e ative:

```bash
gnome-extensions enable app-file-icons@luicfrr.github.io
```

Para instalar a partir do código (precisa de `make`, `zip` e `gettext`): `make install`.

### PDFs ainda aparecem com miniatura?

São miniaturas antigas em cache. Limpe e reabra o Arquivos:

```bash
rm -rf ~/.cache/thumbnails
nautilus -q
```

## Logos de linguagens

Coloque arquivos `.svg` ou `.png` em `~/.local/share/app-file-icons/`, com o nome
do tipo. Os ícones se atualizam sozinhos. Exemplo para `.py`, com um logo do
projeto [Devicon](https://github.com/devicons/devicon):

```bash
mkdir -p ~/.local/share/app-file-icons
curl -Lo ~/.local/share/app-file-icons/python.svg \
  https://raw.githubusercontent.com/devicons/devicon/master/icons/python/python-original.svg
```

Para descobrir o nome, rode `gio info -a standard::content-type arquivo`: em
`text/x-python3`, valem `text-x-python3`, `python3` e `python`. Um logo nessa
pasta tem prioridade sobre todas as outras regras, exceto em pastas, discos,
executáveis, arquivos `.desktop` e binários desconhecidos
(`application/octet-stream`), que sempre mantêm o ícone do sistema.

## Como funciona

O GNOME escolhe o ícone de um arquivo pelo tipo MIME, sem olhar o aplicativo
padrão. A extensão gera o tema `~/.local/share/icons/AppFileIcons`, que herda o
tema atual e troca só os ícones dos tipos de arquivo que têm um app padrão ou
um logo seu.

| Arquivo | Função |
|---|---|
| `src/extension.js` | Ativa e restaura o tema, e observa as mudanças |
| `src/generator.js` | Gera os ícones, em um processo separado do Shell |
| `src/prefs.js` | Janela de preferências |
| `po/` | Traduções |

## Traduções

Rode `make pot`, copie `po/app-file-icons.pot` para `po/<idioma>.po` e traduza.
O `make pack` inclui todos os idiomas de `po/`.

## Compatibilidade

Declarada para o GNOME 46 a 51. Testada no GNOME 46 e no GNOME 51.2 (Fedora 45
Workstation). O GNOME 47 a 50 não foi testado.

## Remoção

```bash
gnome-extensions disable app-file-icons@luicfrr.github.io
gnome-extensions uninstall app-file-icons@luicfrr.github.io
rm -rf ~/.local/share/icons/AppFileIcons ~/.local/share/app-file-icons
```

## Uso de IA

O código foi gerado com IA (Claude). Não envie ao extensions.gnome.org: as regras
do site não aceitam extensões geradas por IA.

## Licença

MIT. Veja [LICENSE](LICENSE).
