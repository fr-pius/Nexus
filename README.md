# Nexus — ALCE

Sistema de apoio à Hospedaria do Mosteiro da Santa Cruz. O Nexus centraliza as consultas de chegadas, a avaliação de solicitações de hospedagem, a consulta de cadastros de hóspedes, o acompanhamento dos cômodos, a consulta do consumo da Hospedaria e a administração de permissões.

**Estado documentado em 30/12/2026:** versão 0.9, conforme a constante `SISTEMA` em `Sistema.gs`. Este documento descreve o código existente na branch `main` e serve como ponto de partida para retomar o desenvolvimento, inclusive em novos chats.

## 1. Arquitetura

- **Servidor:** Google Apps Script, com JavaScript e runtime V8.
- **Interface:** HTML, CSS e JavaScript nativos, servidos pelo `HtmlService`.
- **Dados:** Google Planilhas, que permanece como fonte oficial dos registros.
- **Comunicação:** chamadas assíncronas por `google.script.run` e rotas GET do Web App.
- **Autenticação:** conta institucional Google Workspace e controle de permissões no servidor.
- **Implantação:** Google Apps Script Web App, com sincronização pelo GitHub Actions e Google Clasp.

## 2. Estrutura do repositório

| Arquivo | Responsabilidade |
| --- | --- |
| [Sistema.gs](Sistema.gs) | Lógica do servidor, consultas, solicitações, quartos, permissões, impressão e utilitários. |
| [Alce2.html](Alce2.html) | Interface web principal: Início, Cadastros, Quartos, Total, Abastecimento e Permissões. |
| [FolhaChegadas.html](FolhaChegadas.html) | Folha de chegadas formatada para impressão em A4. |
| [Alce.html](Alce.html) | Recurso de imagem legado do ALCE. |
| [mapa.html](mapa.html) | Protótipo visual e interativo do mapa do Mosteiro. |
| [appsscript.json](appsscript.json) | Manifesto e configuração do Web App. |
| [sincronizar-apps-script.yml](.github/workflows/sincronizar-apps-script.yml) | Automação de sincronização e publicação. |
| [publicar-nexus.yml](.github/workflows/publicar-nexus.yml) | Workflow de publicação manual. |

## 3. Funcionalidades atuais

### Início: lista de chegadas

O usuário seleciona um ou mais meses e consulta as hospedagens confirmadas. O servidor reúne os dados das abas de cadastro e solicitação, aplica as alterações virtuais previstas pelas regras do sistema antes de filtrar os registros, relaciona os registros correspondentes quando possível e ordena as chegadas cronologicamente.

Funções principais: `consultarChegadasPeloAlce()`, `obterListaChegadas()` e `obterListaChegadasInterno_()`.

A lista pode ser impressa em formato A4. A função `prepararFolhaChegadas()` prepara temporariamente os dados, e `FolhaChegadas.html` apresenta o documento.

### Início: solicitações para avaliação

A fila reúne registros cujo Status permanece vazio. Os usuários autorizados podem avaliar as solicitações e definir um dos estados previstos: Confirmado, Cancelado, Em andamento, Concluído ou Neutro.

O servidor confere novamente a identidade do registro antes de atualizar o Status e utiliza um bloqueio para evitar gravações concorrentes.

Funções principais: `obterSolicitacoesPendentesNexus()` e `atualizarStatusSolicitacaoNexus()`.

### Cadastros

A aba Cadastros reúne as consultas de cadastros de hóspedes e solicitações de hospedagem, com pesquisa por nome civil, nome religioso ou CPF. Na seção de cadastros é possível filtrar os cadastros válidos ou duplicados. A visualização inicial exibe os cadastros válidos; o filtro Todos os cadastros inclui o histórico. A duplicidade é identificada pelo CPF normalizado entre registros com Status Confirmado ou Concluído. Cadastros cancelados ou com outros Status não são considerados válidos para essa identificação, mas permanecem disponíveis para consulta.

Os cadastros válidos duplicados são agrupados para comparação. Usuários autorizados podem atualizar o Status de qualquer cadastro, duplicado ou não, pelo mesmo menu da avaliação de solicitações; nenhum registro é excluído, e somente a célula Status é modificada. Os cartões de informações têm altura limitada e rolagem interna, mantendo os controles de edição e Status fora da área rolável. A consulta exige a permissão específica Consultar cadastros; a alteração também exige a permissão de atualizar Status.

### Edição e inclusão manual de registros

O editor de cadastros e solicitações exibe os valores atualizados dos campos e grava somente as alterações solicitadas como comandos virtuais, acrescentados após o último conteúdo da linha (por exemplo, `D. Novo valor`). As respostas originais, o carimbo de data/hora e a coluna Status não são regravados por esse editor. O Status continua sujeito às operações administrativas próprias.

A inclusão manual usa o mesmo esquema de campos dos formulários, mas grava em abas separadas na mesma planilha: **Cadastros Manuais** e **Solicitações Manuais**. Cada aba é criada na primeira inclusão correspondente, com cabeçalhos equivalentes à aba de origem. O carimbo de data/hora é gerado automaticamente. O registro pode ficar pendente de avaliação ou receber Status na inclusão, quando autorizado.

As quatro abas são lidas conjuntamente nas consultas de chegadas, na associação de cadastro e solicitação pelo CPF, na avaliação de pendências e na consulta de registros. Duplicidades de cadastros válidos são detectadas inclusive entre o Google Forms e a inclusão manual. A interface distingue a origem dos registros. Os cabeçalhos das abas manuais devem permanecer alinhados com os dos formulários.

Permissões específicas: Consultar cadastros, Consultar solicitações, Editar informações dos registros, Adicionar registros manualmente e Atualizar Status. A edição e a inclusão também exigem a permissão de consulta do respectivo tipo de registro.

### Quartos e Total

- **Quartos:** cômodos ativos, com visões Global, Hospedaria e Clausura.
- **Total:** cadastro completo, incluindo os cômodos inativos.
- Indicadores de ocupação, disponibilidade e arrumação.
- Edição administrativa das informações de cada cômodo, incluindo identificação, ocupação e previsão de saída.

Funções principais: `obterQuartosNexus()`, `renomearComodoNexus()` e `salvarCelaNexus()`.

### Abastecimento

A aba Abastecimento é destinada ao registro e à consulta do consumo de quaisquer itens da Hospedaria, não apenas alimentos. A infraestrutura utiliza a aba `Abastecimento` da mesma planilha do Nexus, inicializada sem dados na primeira consulta pela Hospedaria. O esquema inicial contém: Data inicial, Data final, Item, Categoria, Quantidade, Unidade, Observações e Fonte. É possível registrar um consumo em um dia ou durante um período; não se deve inventar informações ausentes nos dados de origem.

A interface permite consultar e pesquisar por item ou categoria, sem edição ou inclusão manual pelo Nexus. Os lançamentos serão organizados a partir dos dados brutos fornecidos pelo responsável. A consulta requer a permissão Consultar abastecimento. Não são realizadas somas automáticas de quantidades com unidades ou períodos diferentes.

### Mapa do Mosteiro

O mapa é um protótipo separado com navegação interativa, iluminação conforme a hora do dia e estatísticas ilustrativas. A conexão com os dados reais do Nexus ainda não está implementada.

Também existem funções legadas de integração com o menu da planilha e de registro de feedback. A presença dessas funções no código não significa que todas estejam disponíveis na interface web atual.

## 4. Regras fundamentais de manutenção

- Preservar as respostas originais dos formulários.
- Aplicar os comandos virtuais de alteração à cópia em memória antes da filtragem, sem modificar os registros de origem.
- Tratar o Status como coluna administrativa: os comandos virtuais não podem alterá-lo.
- Ao avaliar uma solicitação, alterar somente a célula Status do registro correspondente.
- Preservar os dados existentes durante inicializações e migrações do cadastro de cômodos.
- Não sobrescrever a coluna Ativa durante a edição ordinária de um cômodo.
- Não utilizar dados fictícios nas planilhas de produção.
- Registrar novas inclusões manuais em abas próprias e preservar as respostas originais dos formulários.

## 5. Autenticação e autorização

A autenticação é delegada ao Google Workspace. O Web App utiliza a configuração do manifesto `appsscript.json`, e a identidade do visitante é obtida no servidor por meio da sessão Google.

O Nexus mantém permissões por operação e uma administração institucional. As funções `exigirPermissaoNexus_()` e `exigirAdminNexus_()` concentram as verificações de acesso correspondentes.

Regras de acesso aprovadas:

- A consulta de quartos e cômodos é disponível às contas institucionais, sem necessidade de permissão específica. A edição permanece sujeita às permissões administrativas existentes.
- A administração das permissões permanece sob responsabilidade da Hospedaria.
- A incorporação da interface principal em outras páginas é permitida, respeitadas as verificações de acesso do Nexus.
- A geração e a abertura da folha de chegadas para impressão são reservadas aos usuários autorizados a consultar chegadas.

Ao desenvolver novos módulos, conferir as permissões no servidor, e não apenas a visibilidade dos controles na interface. Não introduzir um sistema próprio de senhas ou tokens de login sem uma decisão expressa sobre a arquitetura.

## 6. Sincronização e publicação

A branch principal é `main`. O workflow de sincronização utiliza o Clasp para enviar o código ao Apps Script e, após sucesso, atualizar a implantação existente. O workflow manual de publicação também verifica a sincronização correspondente ao commit.

As credenciais da automação são mantidas nos Secrets do GitHub Actions, fora do código versionado. Não registrar seus valores em arquivos, logs ou chats.

**Atenção:** qualquer push na `main`, inclusive uma mudança exclusivamente documental, pode disparar a automação de publicação. Conferir o resultado em [GitHub Actions](https://github.com/fr-pius/Nexus/actions). Um commit bem-sucedido não comprova, por si só, que a nova versão está publicada.

## 7. Retomada do projeto em outro Chat

Ao iniciar uma nova conversa, basta informar:

> Vamos retomar o projeto Nexus, no repositório fr-pius/Nexus. Leia o README.md e consulte o código atual da branch main antes de propor qualquer alteração. Preserve as regras existentes e limite as modificações ao que for solicitado.

Orientações para a continuidade:

1. Consultar este README, os arquivos relevantes e os workflows vigentes.
2. Identificar os efeitos sobre a interface, o servidor, as permissões e os dados antes de alterar uma função.
3. Distinguir funcionalidades existentes, protótipos, código legado e propostas futuras.
4. Não presumir que o estado da implantação ou o conteúdo das planilhas pode ser determinado apenas pelo código do GitHub.
5. Atualizar este README quando houver mudanças relevantes no funcionamento ou na arquitetura do Nexus.

O README é um resumo de referência; em caso de divergência, conferir a implementação atual e consultar o responsável pelo projeto antes de alterar regras de funcionamento.
