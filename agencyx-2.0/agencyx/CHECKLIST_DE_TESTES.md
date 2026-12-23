# Checklist de testes — AgencyX (depois de publicar)

Faça com o app já publicado (HTTPS). Marque cada item.

## A. Acesso e segurança
- [ ] Abrir `/dashboard` sem estar logado → vai para `/login`.
- [ ] A tela de login **não** tem opção de criar conta.
- [ ] Tentar criar conta pela API de signup (ou no Supabase com signup desativado) → recusado.
- [ ] Login com senha errada → "E-mail ou senha incorretos." (igual para e-mail que não existe).
- [ ] Login com `?next=//site-externo.com` → entra normalmente no painel (não sai do app).
- [ ] Botão **Sair** → volta ao login; voltar no navegador não mostra dados.

## B. Convite e senha
- [ ] Convidar um e-mail novo (Authentication → Users → Invite user).
- [ ] O e-mail chega (confira spam) e o link abre "Defina sua senha".
- [ ] Senha com menos de 8 caracteres é recusada; senhas diferentes são recusadas.
- [ ] Depois de salvar a senha, entra direto no painel.
- [ ] "Esqueci minha senha" → e-mail chega → link cria nova senha → login funciona.
- [ ] Usar o mesmo link de convite uma segunda vez → "link inválido ou expirou".

## C. Clientes
- [ ] Cadastrar cliente (nome + contato).
- [ ] Nome vazio não é aceito.
- [ ] Buscar cliente pelo nome.
- [ ] Editar contato e salvar.
- [ ] Excluir cliente **sem** campanhas → some da lista.
- [ ] Excluir cliente **com** campanhas → mostra aviso e o cliente continua.

## D. Campanhas
- [ ] Sem clientes, "Nova campanha" leva ao cadastro de cliente.
- [ ] Criar campanha escolhendo cliente; aparece como **Rascunho**.
- [ ] Mudar status para **Em produção** e **Concluída** direto na tabela.
- [ ] Editar nome/observação/cliente.
- [ ] Buscar campanha pelo nome ou cliente.
- [ ] Excluir campanha.

## E. Painel
- [ ] Contadores (campanhas, clientes, em produção) batem com as listas.
- [ ] "Campanhas recentes" mostra cliente, data e status certos.
- [ ] "Atividade recente" registra cadastros, edições, mudanças de status e exclusões.

## F. Persistência e outros dispositivos
- [ ] Atualizar a página (F5): tudo continua.
- [ ] Abrir no celular com a mesma conta: mesmos clientes e campanhas.
- [ ] Criar algo no celular → aparece no computador após atualizar.
- [ ] Limpar os dados do navegador e entrar de novo: tudo continua (não depende do navegador).

## G. Equipe e isolamento
- [ ] Convidar uma segunda pessoa: ela entra e vê os mesmos dados (workspace compartilhado).
- [ ] (Opcional) Criar um segundo workspace manualmente no banco com outro usuário: ele **não** vê os dados do primeiro.

## H. Importar dados do protótipo 1.0
- [ ] No computador do protótipo: `npm run dev:legacy` (porta 8000), entrar e clicar **Importar agora**.
- [ ] Conferir clientes, campanhas, status e datas importados; sem duplicar clientes.
- [ ] O aviso não volta depois de importar.

## I. Celular e instalação (PWA)
- [ ] No celular, o botão ☰ abre o menu; escolher uma tela fecha o menu.
- [ ] Nenhuma tela rola para o lado; os formulários cabem na tela.
- [ ] Android/Chrome: menu → **Instalar app** / **Adicionar à tela inicial**.
- [ ] iPhone/Safari: Compartilhar → **Adicionar à Tela de Início**.
- [ ] Abrir o app instalado: abre em tela cheia, no painel.
- [ ] Modo avião: abre a página "Sem conexão" (e não dados antigos).

## K. Produtos
- [ ] Menu **Produtos** → "Nenhum produto cadastrado".
- [ ] **Novo produto**: nome, preço `59,90`, preço "de" `69,90`, unidade `kg`, uma campanha e 2 fotos → card aparece com as imagens, os preços e "2 imagens".
- [ ] Preço com letras (`abc`) é recusado **sem apagar** o que você já digitou.
- [ ] Preço "de" menor que o preço "por" é recusado.
- [ ] Arquivo que não é imagem (PDF, .txt) é recusado com aviso.
- [ ] **Editar**: remover uma imagem, adicionar outra, mudar o preço → tudo persiste após F5.
- [ ] **Importar lista de preços**: colar 3 linhas boas e 1 sem preço → prévia mostra "3 prontos" e "1 com problema" → importar.
- [ ] Buscar por nome e filtrar por campanha.
- [ ] **Excluir** um produto com imagens → some da lista (e as imagens somem do armazenamento).
- [ ] No celular: 2 colunas de cards, sem rolagem lateral, importação cabe na tela.
- [ ] Segunda conta (outra agência, se houver): não vê produtos nem imagens da primeira.

## J. Qualidade de produção
- [ ] Endereço abre com cadeado (HTTPS) no domínio próprio.
- [ ] Página inexistente (`/qualquer-coisa`) mostra "Página não encontrada".
- [ ] Nada de chaves secretas no código do navegador (F12 → Fontes → procure por `service_role`: não deve existir).
- [ ] Vercel → Deployments sem erros; Supabase → Logs sem erros repetidos.
