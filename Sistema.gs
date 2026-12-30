 // ============================================================
// ARQUIVO: Sistema.gs
// ============================================================


const SISTEMA = {
  nome: "Nexus",
  versao: "0.9",
  mosteiro: "Mosteiro da Santa Cruz"
};

const CAMPOS = {

  status: "Status",

  nomeCivil: "Nome civil completo",

  nomeReligioso: "Nome religioso",

  chegada: "Data prevista de chegada:",

  partida: "Data prevista de partida:",

  motivo: "Motivo principal da estada:"

};

function sobreSistema() {

  SpreadsheetApp.getUi().alert(

    SISTEMA.nome +
    "\nVersão " + SISTEMA.versao +

    "\n\n" +

    SISTEMA.mosteiro +

    "\n\nSistema de apoio à Hospedaria."

  );

}

// ============================================================
// ARQUIVO: Principal.gs
// ============================================================


function sobreSistema() {

  SpreadsheetApp.getUi().alert(

    SISTEMA.nome +
    "\nVersão " + SISTEMA.versao +

    "\n\n" +

    SISTEMA.mosteiro +

    "\n\nSistema de apoio à Hospedaria."

  );

}


function onOpen() {

  SpreadsheetApp.getUi()

    .createMenu("Alce")

    .addItem("Chegadas", "mostrarTelaChegadas")

    .addItem("📤 Gerar Lista de Saídas", "emDesenvolvimento")

    .addItem("🏠 Hóspedes Presentes", "emDesenvolvimento")

    .addSeparator()

    .addItem("📊 Estatísticas", "emDesenvolvimento")

    .addItem("⚙️ Configurações", "emDesenvolvimento")

    .addSeparator()

    .addItem("ℹ Sobre o Sistema", "sobreSistema")

    .addToUi();

}


function emDesenvolvimento() {

  SpreadsheetApp.getUi().alert(

    "Esta função ainda está em desenvolvimento."

  );

}function onOpen() {

  SpreadsheetApp.getUi()
    .createMenu("Alce")
    .addItem("Chegadas", "mostrarTelaChegadas")
    .addItem("📤 Gerar Lista de Saídas", "emDesenvolvimento")
    .addItem("🏠 Hóspedes Presentes", "emDesenvolvimento")
    .addSeparator()
    .addItem("📊 Estatísticas", "emDesenvolvimento")
    .addItem("⚙️ Configurações", "emDesenvolvimento")
    .addSeparator()
    .addItem("ℹ Sobre o Sistema", "sobreSistema")
    .addToUi();

}

function emDesenvolvimento() {

  SpreadsheetApp.getUi().alert(
    "Esta função ainda está em desenvolvimento."
  );

}

// ============================================================
// ARQUIVO: Operações.gs
// ============================================================


// ============================================================
// LISTA DE CHEGADAS
// ============================================================
//
// O núcleo da operação é:
//
//     obterListaChegadas(mes)
//
// Essa função:
// 1. Lê as duas abas.
// 2. Cria uma cópia atualizada de cada registro.
// 3. Examina TODAS as colunas de modificação.
// 4. Aplica as modificações à cópia.
// 5. Só então verifica Status, CPF e datas.
// 6. Filtra pelo mês solicitado.
// 7. Ordena por data de chegada.
// 8. Devolve a lista.
//
// A função listaChegadas() usa esse núcleo para abrir a interface
// dentro da planilha.
//
// O Web App também usará o mesmo núcleo através de doGet().
//
// As respostas originais dos formulários NUNCA são alteradas.
//
// Regra das modificações:
//
//     X. texto
//
// significa:
//
//     substituir completamente o conteúdo da coluna X
//     pelo texto que aparece depois do ponto.
//
// Exemplo:
//
//     H. 15/10/2026 08:00
//
// faz a coluna H passar a conter a data 15/10/2026 08:00
// na cópia utilizada pelo ALCE.
//
// IMPORTANTE:
//
// As modificações são processadas ANTES da filtragem.
// ============================================================



// ============================================================
// INTERFACE DA PLANILHA
// ============================================================
//
// Mantém o comportamento atual.
//
// Solicita o mês, obtém a lista pelo núcleo e abre
// a interface FolhaChegadas.
//
// ============================================================

function listaChegadas() {

  const ui =
    SpreadsheetApp.getUi();


  // ==========================================================
  // SOLICITA O MÊS
  // ==========================================================

  const mes =
    solicitarMes();

  if (mes === null) {
    return;
  }


  // ==========================================================
  // OBTÉM A LISTA
  // ==========================================================

  const lista =
    obterListaChegadas(
      mes
    );


  // ==========================================================
  // ABRE A FOLHA A4 EM HTML
  // ==========================================================

  const template =
    HtmlService.createTemplateFromFile(
      "FolhaChegadas"
    );


  template.lista =
    lista;


  template.mes =
    mes;


  template.nomeMes =
    obterNomeMes(
      mes
    );


  const html =
    template
      .evaluate()
      .setWidth(900)
      .setHeight(700);


  ui.showModalDialog(
    html,
    "Lista de Chegadas"
  );

}



// ============================================================
// NÚCLEO DA LISTA DE CHEGADAS
// ============================================================
//
// Esta é a parte central da operação.
//
// Ela NÃO abre interface.
//
// Ela NÃO pergunta o mês.
//
// Ela simplesmente recebe o mês e devolve os dados.
//
// Isso permite que:
// - a planilha use a função;
// - o Web App use a mesma função;
// - futuras interfaces usem a mesma função.
//
// ============================================================

function obterListaChegadasInterno_(mes) {

  const planilha =
    SpreadsheetApp.getActiveSpreadsheet();


  // ==========================================================
  // ABAS
  // ==========================================================

  const abaCadastro =
    planilha.getSheetByName(
      "Cadastro de Hóspedes"
    );

  const abaSolicitacoes =
    planilha.getSheetByName(
      "Solicitação de Hospedagem"
    );


  if (
    !abaCadastro ||
    !abaSolicitacoes
  ) {

    throw new Error(
      "Não foi possível localizar uma das abas necessárias."
    );

  }


  // ==========================================================
  // LEITURA DOS DADOS
  // ==========================================================

  const fontes = lerFontesRegistrosNexus_(planilha);
  const dadosCadastro = juntarDadosRegistrosNexus_(fontes, "cadastros");
  const dadosSolicitacoes = juntarDadosRegistrosNexus_(fontes, "solicitacoes");

  if (
    dadosCadastro.length === 0 ||
    dadosSolicitacoes.length === 0
  ) {

    throw new Error(
      "Uma das abas não possui dados."
    );

  }


  // ==========================================================
  // CABEÇALHOS E COLUNAS
  // ==========================================================

  const cabecalhoCadastro =
    dadosCadastro[0];

  const cabecalhoSolicitacoes =
    dadosSolicitacoes[0];

  // Identifica as colunas de data uma única vez por consulta.
  // A união reproduz o comportamento anterior, que examinava as
  // duas abas para cada comando virtual encontrado.
  const colunasData = obterIndicesColunasDataNexus_([
    cabecalhoCadastro,
    cabecalhoSolicitacoes
  ]);

  const colCadastro =
    localizarColunas(
      cabecalhoCadastro
    );


  const colSolicitacoes =
    localizarColunas(
      cabecalhoSolicitacoes
    );


  // ==========================================================
  // ÍNDICES — CADASTRO
  // ==========================================================

  const indiceStatusCadastro =
    colCadastro[
      campo("Status")
    ];


  const indiceCPFCadastro =
    colCadastro[
      campo("CPF")
    ];


  const indiceChegadaCadastro =
    colCadastro[
      campo("Previsão de Chegada")
    ];


  const indicePartidaCadastro =
    colCadastro[
      campo("Previsão de Partida")
    ];


  const indiceMotivoCadastro =
    colCadastro[
      campo("Motivo Principal da Hospedagem")
    ];

 const indiceNomeSolicitacao =
  colSolicitacoes[
    campo("Nome")
  ];

  const indiceNomeReligiosoCadastro =
    colCadastro[
      campo("Nome religioso")
    ];


  const indiceNomeCivilCadastro =
    colCadastro[
      campo("Nome civil completo")
    ];


  // ==========================================================
  // ESTADO — CADASTRO DE HÓSPEDES
  //
  // K = coluna 11 da planilha
  // Índice JavaScript = 10
  // ==========================================================

  const indiceEstadoCadastro = 10;



  // ==========================================================
  // ÍNDICES — SOLICITAÇÕES
  // ==========================================================

  const indiceStatusSolicitacao =
    colSolicitacoes[
      campo("Status")
    ];


  const indiceCPFSolicitacao =
    colSolicitacoes[
      campo("CPF")
    ];


  const indiceChegadaSolicitacao =
    colSolicitacoes[
      campo("Previsão de Chegada")
    ];


  const indicePartidaSolicitacao =
    colSolicitacoes[
      campo("Previsão de Partida")
    ];


  const indiceMotivoSolicitacao =
    colSolicitacoes[
      campo("Motivo Principal da Hospedagem")
    ];



  // ==========================================================
  // LISTA FINAL
  // ==========================================================

  const lista = [];
  const mesesSolicitados = new Set(
    (Array.isArray(mes) ? mes : [mes]).map(Number)
  );



  // ==========================================================
  // 1. PRIMEIRAS HOSPEDAGENS
  //    ABA: CADASTRO DE HÓSPEDES
  // ==========================================================

  if (
    indiceStatusCadastro !== undefined &&
    indiceChegadaCadastro !== undefined &&
    indicePartidaCadastro !== undefined &&
    indiceMotivoCadastro !== undefined
  ) {

    for (
      let i = 1;
      i < dadosCadastro.length;
      i++
    ) {


      // ======================================================
      // ATUALIZA O REGISTRO PRIMEIRO
      // ======================================================

      const registro =
        criarRegistroAtualizado(
          dadosCadastro[i],
          indiceStatusCadastro,
          colunasData
        );


      if (!registro) {
        continue;
      }


      const linha =
        registro.linha;



      // ======================================================
      // STATUS ATUALIZADO
      // ======================================================

      const status =
        linha[
          indiceStatusCadastro
        ];


      if (
        String(status)
          .trim()
          .toLowerCase() !== "confirmado"
      ) {

        continue;

      }



      // ======================================================
      // CHEGADA ATUALIZADA
      // ======================================================

      const chegada =
        linha[
          indiceChegadaCadastro
        ];


      if (
        !(chegada instanceof Date) ||
        isNaN(chegada.getTime())
      ) {

        continue;

      }



      // ======================================================
      // FILTRO DO MÊS
      // ======================================================

      if (!mesesSolicitados.has(chegada.getMonth() + 1)) {

        continue;

      }



      // ======================================================
      // NOME ATUALIZADO
      // ======================================================

      const nomeReligioso =
        indiceNomeReligiosoCadastro !== undefined
          ? linha[
              indiceNomeReligiosoCadastro
            ]
          : "";


      const nomeCivil =
        indiceNomeCivilCadastro !== undefined
          ? linha[
              indiceNomeCivilCadastro
            ]
          : "";



      // ======================================================
      // ESTADO ATUALIZADO
      // ======================================================

      const estado =
        linha[
          indiceEstadoCadastro
        ] ?? "";



      // ======================================================
      // ADICIONA À LISTA
      // ======================================================

      lista.push({

        nome:
          nomeReligioso ||
          nomeCivil,

        chegada:
          chegada,

        partida:
          linha[
            indicePartidaCadastro
          ],

        estado:
          estado,

        motivo:
          linha[
            indiceMotivoCadastro
          ]

      });

    }

  }



  // Indexa somente cadastros Confirmados e Concluídos.
  // Se houver mais de um cadastro para o mesmo CPF, Concluído
  // sempre prevalece sobre Confirmado; em empate, mantém o primeiro.
  const cadastroPorCPF = new Map();
  if (indiceCPFCadastro !== undefined && indiceStatusCadastro !== undefined) {
    for (let j = 1; j < dadosCadastro.length; j++) {
      const registroCadastro = criarRegistroAtualizado(
        dadosCadastro[j],
        indiceStatusCadastro,
        colunasData
      );
      if (!registroCadastro) continue;

      const statusCadastro = String(
        registroCadastro.linha[indiceStatusCadastro] ?? ""
      ).trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

      if (statusCadastro !== "confirmado" && statusCadastro !== "concluido") {
        continue;
      }

      const valorCpfCadastro = registroCadastro.linha[indiceCPFCadastro];
      const cpfCadastro = normalizarCpfCadastroNexus_(valorCpfCadastro) ||
        String(valorCpfCadastro ?? "").trim();

      if (!cpfCadastro) continue;

      const existente = cadastroPorCPF.get(cpfCadastro);
      const statusExistente = existente
        ? String(existente.linha[indiceStatusCadastro] ?? "")
            .trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        : "";

      if (!existente || (statusCadastro === "concluido" && statusExistente === "confirmado")) {
        cadastroPorCPF.set(cpfCadastro, registroCadastro);
      }
    }
  }

  // ==========================================================
  // 2. HOSPEDAGENS POSTERIORES
  //    ABA: SOLICITAÇÃO DE HOSPEDAGEM
  // ==========================================================

  if (
  indiceStatusSolicitacao !== undefined &&
  indiceChegadaSolicitacao !== undefined &&
  indicePartidaSolicitacao !== undefined &&
  indiceMotivoSolicitacao !== undefined
) {

    for (
      let i = 1;
      i < dadosSolicitacoes.length;
      i++
    ) {


      // ======================================================
      // ATUALIZA A SOLICITAÇÃO PRIMEIRO
      // ======================================================

      const registroSolicitacao =
        criarRegistroAtualizado(
          dadosSolicitacoes[i],
          indiceStatusSolicitacao,
          colunasData
        );


      if (!registroSolicitacao) {
        continue;
      }


      const linhaSolicitacao =
        registroSolicitacao.linha;



      // ======================================================
      // STATUS ATUALIZADO
      // ======================================================

      const status =
        linhaSolicitacao[
          indiceStatusSolicitacao
        ];


      if (
        String(status)
          .trim()
          .toLowerCase() !== "confirmado"
      ) {

        continue;

      }



      // ======================================================
      // CPF ATUALIZADO
      // ======================================================

      const valorCpfSolicitacao = linhaSolicitacao[indiceCPFSolicitacao];
      const cpf = normalizarCpfCadastroNexus_(valorCpfSolicitacao) ||
        String(valorCpfSolicitacao ?? "").trim();



      // ======================================================
      // PROCURA O CPF NO CADASTRO
      // ======================================================

      const cadastro = cpf
        ? (cadastroPorCPF.get(cpf) || null)
        : null;



      // ======================================================
      // CHEGADA ATUALIZADA DA SOLICITAÇÃO
      // ======================================================

      const chegada =
        linhaSolicitacao[
          indiceChegadaSolicitacao
        ];


      if (
        !(chegada instanceof Date) ||
        isNaN(chegada.getTime())
      ) {

        continue;

      }



      // ======================================================
      // FILTRO DO MÊS
      // ======================================================

      if (!mesesSolicitados.has(chegada.getMonth() + 1)) {

        continue;

      }



     // ======================================================
// NOME E ESTADO
//
// Quando o CPF encontra cadastro, usam-se os dados do
// cadastro atualizado. Caso contrário, usa-se o nome da
// própria solicitação atualizada.
// ======================================================

let nome = "";

let estado = "";


if (cadastro) {

  const linhaCadastro =
    cadastro.linha;


  const nomeReligioso =
    indiceNomeReligiosoCadastro !== undefined
      ? linhaCadastro[
          indiceNomeReligiosoCadastro
        ]
      : "";


  const nomeCivil =
    indiceNomeCivilCadastro !== undefined
      ? linhaCadastro[
          indiceNomeCivilCadastro
        ]
      : "";


  nome =
    nomeReligioso ||
    nomeCivil;


  estado =
    linhaCadastro[
      indiceEstadoCadastro
    ] ?? "";

} else {

  nome =
    indiceNomeSolicitacao !== undefined
      ? linhaSolicitacao[
          indiceNomeSolicitacao
        ]
      : "";

}


if (!String(nome ?? "").trim()) {
  continue;
}



      // ======================================================
      // ADICIONA À LISTA
      // ======================================================

      lista.push({

          nome:
           nome,

        chegada:
          chegada,

        partida:
          linhaSolicitacao[
            indicePartidaSolicitacao
          ],

        estado:
          estado,

        motivo:
          linhaSolicitacao[
            indiceMotivoSolicitacao
          ]

      });

    }

  }



  // ==========================================================
  // 3. ORDENAÇÃO
  // ==========================================================

  lista.sort(
    function(a, b) {

      return (
        a.chegada -
        b.chegada
      );

    }
  );


  return lista;

}


function obterListaChegadas(mes) {
  exigirPermissaoNexus_("consultar_chegadas");
  return obterListaChegadasInterno_(mes);
}

// ============================================================
// CRIA O ESTADO ATUALIZADO DE UM REGISTRO
// ============================================================
//
// Recebe uma linha original e cria uma cópia.
//
// TODAS as colunas posteriores à coluna Status são examinadas.
//
// Se uma célula contiver:
//
//     X. texto
//
// o conteúdo da coluna X da cópia será substituído.
//
// A linha original nunca é modificada.
//
// ============================================================

function criarRegistroAtualizado(
  linhaOriginal,
  indiceStatus,
  colunasData
) {

  if (
    !Array.isArray(linhaOriginal) ||
    indiceStatus === undefined
  ) {

    return null;

  }


  // ==========================================================
  // CÓPIA DA LINHA ORIGINAL
  // ==========================================================

  const linha =
    linhaOriginal.slice();



  // ==========================================================
  // EXAMINA TODAS AS COLUNAS DE MODIFICAÇÃO
  // ==========================================================

  for (
    let indice = indiceStatus + 1;
    indice < linhaOriginal.length;
    indice++
  ) {


    const valor =
      String(
        linhaOriginal[indice] ?? ""
      ).trim();


    if (!valor) {
      continue;
    }



    // ========================================================
    // RECONHECE:
    //
    // X. texto
    // AA. texto
    // AB. texto
    // etc.
    // ========================================================

    const correspondencia =
      valor.match(
        /^([A-Z]+)\.\s*([\s\S]*)$/i
      );


    if (!correspondencia) {
      continue;
    }


    const letra =
      correspondencia[1]
        .toUpperCase();


    const texto =
      correspondencia[2].trim();


    const numeroColuna =
      converterLetraParaNumero(
        letra
      );


    if (
      numeroColuna === null
    ) {

      continue;

    }


    const indiceColuna =
      numeroColuna - 1;


    // O Status é uma coluna administrativa especial.
    // Ele nunca é alterado por comandos virtuais: sua alteração
    // é feita diretamente pelo menu suspenso da planilha/Nexus.
    if (indiceColuna === indiceStatus) {
      Logger.log("COMANDO IGNORADO: Status só pode ser alterado diretamente.");
      continue;
    }


    // ========================================================
    // COLUNA ALVO EXISTE?
    // ========================================================

    if (
      indiceColuna < 0 ||
      indiceColuna >= linha.length
    ) {

      Logger.log(
        "MODIFICAÇÃO IGNORADA: " +
        "coluna " +
        letra +
        " não existe na linha."
      );

      continue;

    }



    // ========================================================
    // REGISTRA O COMANDO
    // ========================================================

    Logger.log(
      "COMANDO ENCONTRADO: " +
      valor +
      " | coluna-alvo: " +
      letra +
      " | índice: " +
      indiceColuna +
      " | novo valor: " +
      texto
    );



    // ========================================================
    // DETERMINA SE A COLUNA ALVO É UMA DATA
    // ========================================================

    const colunaEhData = colunasData instanceof Set
      ? colunasData.has(indiceColuna)
      : verificarSeColunaEhData(indiceColuna);


    if (colunaEhData) {


      const novaData =
        converterTextoParaData(
          texto
        );


      if (novaData) {

        linha[indiceColuna] =
          novaData;


        Logger.log(
          "DATA ATUALIZADA: " +
          letra +
          " = " +
          novaData
        );

      } else {

        linha[indiceColuna] =
          texto;


        Logger.log(
          "ATENÇÃO: não foi possível " +
          "converter para data: " +
          texto
        );

      }

    } else {


      // ======================================================
      // COLUNA NORMAL
      // ======================================================

      linha[indiceColuna] =
        texto;

    }

  }


  return {
    linha:
      linha
  };

}



// ============================================================
// VERIFICA SE UMA COLUNA É UMA COLUNA DE DATA
// ============================================================

// Prepara, a partir dos cabeçalhos já disponíveis, os índices das
// colunas que representam datas em qualquer uma das abas.
function obterIndicesColunasDataNexus_(cabecalhosAbas) {
  const indices = new Set();
  const chegada = campo("Previsão de Chegada");
  const partida = campo("Previsão de Partida");

  (cabecalhosAbas || []).forEach(function(cabecalho) {
    (cabecalho || []).forEach(function(titulo, indice) {
      const tituloNormalizado = campo(titulo || "");
      if (tituloNormalizado === chegada || tituloNormalizado === partida) {
        indices.add(indice);
      }
    });
  });

  return indices;
}

function verificarSeColunaEhData(
  indiceColuna
) {

  const planilha =
    SpreadsheetApp.getActiveSpreadsheet();


  const abas = [

    planilha.getSheetByName(
      "Cadastro de Hóspedes"
    ),

    planilha.getSheetByName(
      "Solicitação de Hospedagem"
    )

  ];


  for (
    let i = 0;
    i < abas.length;
    i++
  ) {

    const aba =
      abas[i];


    if (!aba) {
      continue;
    }


    const ultimaColuna = aba.getLastColumn();

    if (
      indiceColuna < 0 ||
      indiceColuna >= ultimaColuna
    ) {
      continue;
    }

    // A verificação depende apenas do cabeçalho desta coluna.
    // Não há motivo para carregar todas as linhas da aba.
    const titulo = String(
      aba.getRange(1, indiceColuna + 1).getValue() ?? ""
    ).trim();


    const tituloNormalizado =
      campo(titulo);


    if (
      tituloNormalizado ===
        campo("Previsão de Chegada") ||

      tituloNormalizado ===
        campo("Previsão de Partida")
    ) {

      return true;

    }

  }


  return false;

}



// ============================================================
// CONVERTE TEXTO EM DATA
// ============================================================
//
// Formatos aceitos:
//
// DD/MM/AAAA
// DD/MM/AAAA HH:MM
// DD/MM/AAAA HH:MM:SS
//
// ============================================================

function converterTextoParaData(
  texto
) {

  const valor =
    String(texto).trim();


  const correspondencia =
    valor.match(
      /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/
    );


  if (!correspondencia) {
    return null;
  }


  const dia =
    Number(
      correspondencia[1]
    );


  const mes =
    Number(
      correspondencia[2]
    );


  const ano =
    Number(
      correspondencia[3]
    );


  const hora =
    correspondencia[4] !== undefined
      ? Number(
          correspondencia[4]
        )
      : 0;


  const minuto =
    correspondencia[5] !== undefined
      ? Number(
          correspondencia[5]
        )
      : 0;


  const segundo =
    correspondencia[6] !== undefined
      ? Number(
          correspondencia[6]
        )
      : 0;



  // ==========================================================
  // VALIDA HORÁRIO
  // ==========================================================

  if (
    hora < 0 ||
    hora > 23 ||
    minuto < 0 ||
    minuto > 59 ||
    segundo < 0 ||
    segundo > 59
  ) {

    return null;

  }



  // ==========================================================
  // CRIA A DATA
  // ==========================================================

  const data =
    new Date(
      ano,
      mes - 1,
      dia,
      hora,
      minuto,
      segundo
    );



  // ==========================================================
  // CONFIRMA QUE A DATA EXISTE
  // ==========================================================

  if (
    data.getFullYear() !== ano ||
    data.getMonth() !== mes - 1 ||
    data.getDate() !== dia ||
    data.getHours() !== hora ||
    data.getMinutes() !== minuto ||
    data.getSeconds() !== segundo
  ) {

    return null;

  }


  return data;

}



// ============================================================
// CRIA A FOLHA FORMATADA
// ============================================================
//
// Infraestrutura mantida da versão anterior.
//
// ============================================================

function criarFolhaChegadas(
  lista,
  mes
) {

  const planilha =
    SpreadsheetApp.getActiveSpreadsheet();


  const nomeMes =
    obterNomeMes(
      mes
    );


  const nomeAba =
    "Chegadas - " +
    nomeMes;



  // ==========================================================
  // REMOVE FOLHA ANTERIOR
  // ==========================================================

  const antiga =
    planilha.getSheetByName(
      nomeAba
    );


  if (antiga) {

    planilha.deleteSheet(
      antiga
    );

  }



  // ==========================================================
  // CRIA NOVA FOLHA
  // ==========================================================

  const aba =
    planilha.insertSheet(
      nomeAba
    );



  // ==========================================================
  // TÍTULO
  // ==========================================================

  aba.getRange(
    "A1:D1"
  )
  .merge()
  .setValue(
    "LISTA DE CHEGADAS"
  )
  .setFontFamily(
    "Georgia"
  )
  .setFontSize(
    20
  )
  .setFontWeight(
    "bold"
  )
  .setHorizontalAlignment(
    "center"
  )
  .setVerticalAlignment(
    "middle"
  );



  aba.getRange(
    "A2:D2"
  )
  .merge()
  .setValue(
    nomeMes.toUpperCase()
  )
  .setFontFamily(
    "Georgia"
  )
  .setFontSize(
    13
  )
  .setFontWeight(
    "bold"
  )
  .setHorizontalAlignment(
    "center"
  );



  // ==========================================================
  // CABEÇALHO
  // ==========================================================

  aba.getRange(
    "A4:D4"
  )
  .setValues([[
    "Hóspede",
    "Chegada",
    "Partida",
    "Motivo"
  ]])
  .setFontFamily(
    "Georgia"
  )
  .setFontWeight(
    "bold"
  )
  .setHorizontalAlignment(
    "center"
  )
  .setVerticalAlignment(
    "middle"
  );



  // ==========================================================
  // DADOS
  // ==========================================================

  if (
    lista.length > 0
  ) {

    const valores =
      lista.map(
        function(hospede) {

          return [

            hospede.nome || "",

            hospede.chegada || "",

            hospede.partida || "",

            hospede.motivo || ""

          ];

        }
      );


    aba.getRange(
      5,
      1,
      valores.length,
      4
    )
    .setValues(
      valores
    );



    // --------------------------------------------------------
    // FORMATO DAS DATAS
    // --------------------------------------------------------

    aba.getRange(
      5,
      2,
      valores.length,
      2
    )
    .setNumberFormat(
      "dd/MM/yyyy HH:mm"
    );



    // --------------------------------------------------------
    // FONTE E ALINHAMENTO
    // --------------------------------------------------------

    aba.getRange(
      5,
      1,
      valores.length,
      4
    )
    .setFontFamily(
      "Georgia"
    )
    .setVerticalAlignment(
      "middle"
    );


    aba.getRange(
      5,
      2,
      valores.length,
      2
    )
    .setHorizontalAlignment(
      "center"
    );

  }



  // ==========================================================
  // BORDAS
  // ==========================================================

  const ultimaLinha =
    Math.max(
      4,
      lista.length + 4
    );


  aba.getRange(
    4,
    1,
    ultimaLinha - 3,
    4
  )
  .setBorder(
    true,
    true,
    true,
    true,
    true,
    true
  );



  // ==========================================================
  // LARGURAS
  // ==========================================================

  aba.setColumnWidth(
    1,
    230
  );


  aba.setColumnWidth(
    2,
    125
  );


  aba.setColumnWidth(
    3,
    125
  );


  aba.setColumnWidth(
    4,
    330
  );



  // ==========================================================
  // ALTURAS
  // ==========================================================

  aba.setRowHeight(
    1,
    35
  );


  aba.setRowHeight(
    2,
    25
  );


  aba.setRowHeight(
    4,
    30
  );



  // ==========================================================
  // CONFIGURAÇÕES
  // ==========================================================

  aba.setFrozenRows(
    4
  );


  aba.setHiddenGridlines(
    true
  );


  planilha.setActiveSheet(
    aba
  );

}



// ============================================================
// NOME DOS MESES
// ============================================================

function obterNomeMes(
  mes
) {

  const meses = [

    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro"

  ];


  return meses[
    mes - 1
  ];

}



// ============================================================
// WEB APP — PORTA DE ENTRADA
// ============================================================
//
// A interface web poderá chamar:
//
//     /exec?acao=chegadas&mes=9
//
// O Nexus então executará exatamente a mesma lógica usada
// pela interface da planilha.
//
// ============================================================

function doGet(e) {

  try {

    const acao =
      e && e.parameter
        ? e.parameter.acao
        : null;

    // ============================================================
    // MAPA DO MOSTEIRO
    // ============================================================

    if (
      e &&
      e.parameter &&
      e.parameter.pagina === "mapa"
    ) {

      return HtmlService
        .createHtmlOutputFromFile("mapa")
        .setTitle("Mapa do Mosteiro");

    }
    // ============================================================
    // INTERFACE DO ALCE
    // ============================================================

    if (!acao) {

      const template = HtmlService.createTemplateFromFile("Alce2");
      template.administradorNexus = emailNexus_() === NEXUS_ADMIN_EMAIL;
      return template.evaluate()
        .setTitle("ALCE — Nexus")
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);

    }


    // ============================================================
    // LISTA DE CHEGADAS
    // ============================================================

    if (acao === "chegadas") {

      const mes =
        Number(e.parameter.mes);


      if (
        !Number.isInteger(mes) ||
        mes < 1 ||
        mes > 12
      ) {

        return respostaJson({
          erro:
            "Mês inválido. Informe um valor entre 1 e 12."
        });

      }


      const lista =
        obterListaChegadas(mes);


      const listaSerializada =
  lista.map(function(item) {

    return {

      nome:
        item.nome,

      chegada:
        item.chegada instanceof Date
          ? item.chegada.toISOString()
          : String(
              item.chegada || ""
            ),

      partida:
        item.partida instanceof Date
          ? item.partida.toISOString()
          : String(
              item.partida || ""
            ),

      estado:
        item.estado || "",

      motivo:
        item.motivo || ""

    };

  });


      return respostaJson({

        sistema:
          SISTEMA.nome,

        versao:
          SISTEMA.versao,

        mes:
          mes,

        nomeMes:
          obterNomeMes(mes),

        lista:
          listaSerializada

      });

    }

    if (acao === "folhaChegadas") {

  exigirPermissaoNexus_("consultar_chegadas");

  const token =
    e.parameter
      ? e.parameter.token
      : null;

  if (!token) {

    return HtmlService
      .createHtmlOutput(
        "<p>Não foi possível abrir a folha de chegadas.</p>"
      );

  }

  const cache =
    CacheService.getScriptCache();

  const dadosJson =
    cache.get("folhaChegadas_" + token);

  if (!dadosJson) {

    return HtmlService
      .createHtmlOutput(
        "<p>A folha de chegadas expirou ou não está mais disponível.</p>"
      );

  }

  const dados =
  JSON.parse(dadosJson);


const listaPreparada =
  (dados.lista || []).map(function(item) {

    return {

      nome:
        item.nome || "",

      chegada:
        item.chegada
          ? new Date(item.chegada)
          : "",

      partida:
        item.partida
          ? new Date(item.partida)
          : "",

      estado:
        item.estado || "",

      motivo:
        item.motivo || ""

    };

  });

const template =
  HtmlService
    .createTemplateFromFile(
      "FolhaChegadas"
    );


template.lista =
  listaPreparada;

template.nomeMes =
  dados.nomeMes || "";

  return template
    .evaluate()
    .setTitle("Lista de Chegadas");

}

    // ============================================================
    // AÇÃO DESCONHECIDA
    // ============================================================

    return respostaJson({
      erro: "Ação desconhecida."
    });


  } catch (erro) {

    return respostaJson({
      erro:
        String(
          erro.message || erro
        )
    });

  }

}

// ============================================================
// CONSULTA DO ALCE — INTERFACE WEB
// ============================================================

function consultarChegadasPeloAlce(meses) {

  const listaMeses = Array.isArray(meses)
    ? meses.map(Number)
    : [Number(meses)];

  if (
    !listaMeses.length ||
    listaMeses.some(function(mes) {
      return !Number.isInteger(mes) || mes < 1 || mes > 12;
    })
  ) {
    throw new Error(
      "Seleção inválida. Informe um ou mais meses entre 1 e 12."
    );
  }

  exigirPermissaoNexus_("consultar_chegadas");

  const mesesUnicos = Array.from(new Set(listaMeses));

  // Uma única leitura das duas abas atende a todos os meses escolhidos.
  const lista = obterListaChegadasInterno_(mesesUnicos);

  lista.sort(function(a, b) {
    return a.chegada - b.chegada;
  });

  return lista.map(function(item) {

    return {

      nome:
        item.nome,

      chegada:
        item.chegada instanceof Date
          ? item.chegada.toISOString()
          : String(
              item.chegada || ""
            ),

      partida:
        item.partida instanceof Date
          ? item.partida.toISOString()
          : String(
              item.partida || ""
            ),

      estado:
        item.estado || "",

      motivo:
        item.motivo || ""

    };

  });

}

function prepararFolhaChegadas(lista, nomeMes) {

  exigirPermissaoNexus_("consultar_chegadas");

  const token = Utilities.getUuid();

  const dados = {
    lista: lista || [],
    nomeMes: nomeMes || ""
  };

  

  CacheService
    .getScriptCache()
    .put(
      "folhaChegadas_" + token,
      JSON.stringify(dados),
      600
    );

  const urlBase =
    ScriptApp.getService().getUrl();

  return (
    urlBase +
    "?acao=folhaChegadas&token=" +
    encodeURIComponent(token)
  );
}

// ============================================================
// RESPOSTA JSON
// ============================================================

function respostaJson(
  dados
) {

  return ContentService
    .createTextOutput(
      JSON.stringify(
        dados
      )
    )
    .setMimeType(
      ContentService.MimeType.JSON
    );

}

function registrarFeedback(comentario) {

  if (!comentario || !String(comentario).trim()) {
    throw new Error("O comentário não pode estar vazio.");
  }

  const planilha =
    SpreadsheetApp.openById(
      "190ITb13hbCJuGnoA732I4Cnt3X3TV49PjBqUVtmEacE"
    );

  const aba =
    planilha.getSheetByName("Feedback");

  if (!aba) {
    throw new Error(
      'A aba "Feedback" não foi encontrada.'
    );
  }

  aba.appendRow([
    new Date(),
    String(comentario).trim()
  ]);

  return {
    sucesso: true
  };
}

// ============================================================
// ARQUIVO: Utilitários.gs
// ============================================================


function formatarData(data) {

  if (!(data instanceof Date)) {
    return "";
  }

  return Utilities.formatDate(
    data,
    Session.getScriptTimeZone(),
    "dd/MM/yyyy HH:mm"
  );

}

function localizarColunas(cabecalho) {

  const colunas = {};

  cabecalho.forEach((titulo, indice) => {

    const chave = String(titulo)
      .trim()
      .replace(/\s+/g, " ");

    colunas[chave] = indice;

  });

  return colunas;

}

function campo(nome) {

  return String(nome)
    .trim()
    .replace(/\s+/g, " ");

}

function solicitarMes() {

  const ui = SpreadsheetApp.getUi();

  const resposta = ui.prompt(
    "Lista de Chegadas",
    "Digite o mês desejado (1 a 12):",
    ui.ButtonSet.OK_CANCEL
  );

  if (resposta.getSelectedButton() !== ui.Button.OK)
    return null;

  const mes = Number(resposta.getResponseText());

  if (isNaN(mes) || mes < 1 || mes > 12) {

    ui.alert("Mês inválido.");

    return null;

  }

  return mes;

}

function obterDados() {

  const planilha = SpreadsheetApp.getActiveSpreadsheet();

  const aba = planilha.getActiveSheet();

  return aba.getDataRange().getValues();

}

function obterCabecalho(dados) {

  return dados[0];

}
// ================================================================
// CONVERTE LETRA DA COLUNA EM NÚMERO
// ================================================================
//
// A  = 1
// Z  = 26
// AA = 27
// AB = 28
//
// ================================================================

function converterLetraParaNumero(letra) {

  letra =
    String(letra)
      .trim()
      .toUpperCase();

  if (!/^[A-Z]+$/.test(letra)) {
    return null;
  }

  let numero = 0;

  for (
    let i = 0;
    i < letra.length;
    i++
  ) {

    numero =
      numero * 26 +
      (
        letra.charCodeAt(i) - 64
      );

  }

  return numero;

}
// ================================================================
// CONVERTE NÚMERO DA COLUNA EM LETRA
// ================================================================

function obterLetraColuna(numero) {

  let letra = "";

  while (numero > 0) {

    const resto =
      (numero - 1) % 26;

    letra =
      String.fromCharCode(65 + resto) +
      letra;

    numero =
      Math.floor((numero - 1) / 26);

  }

  return letra;

}


// ================================================================
// APLICA UM COMANDO À LISTA GERADA
// ================================================================

function aplicarComandoNaLista(
  lista,
  linhaOrigem,
  colunas,
  letra,
  texto
) {

  /*
   * Por enquanto o comando é interpretado
   * de acordo com os campos que efetivamente
   * aparecem na lista.
   *
   * L → nome
   * M → chegada
   * N → partida
   * O → motivo
   *
   * Isso nos permite testar a infraestrutura
   * sem alterar o banco de dados.
   */

  const numeroColuna =
    converterLetraParaNumero(letra);

  if (numeroColuna === null) {
    return;
  }


  // --------------------------------------------------------------
  // ATENÇÃO:
  //
  // A lista impressa possui atualmente quatro campos:
  //
  // A = Nome
  // B = Chegada
  // C = Partida
  // D = Motivo
  //
  // Portanto, nesta primeira implementação,
  // só aplicamos modificações a esses campos.
  // --------------------------------------------------------------

  const indice =
    numeroColuna - 1;

  if (indice < 0 || indice > 3) {
    return;
  }


  // --------------------------------------------------------------
  // Identifica a hospedagem correspondente.
  //
  // O vínculo é feito pelos dados de origem,
  // sem modificar a planilha.
  // --------------------------------------------------------------

  const nomeReligioso =
    colunas[campo("Nome religioso")] !== undefined
      ? linhaOrigem[
          colunas[campo("Nome religioso")]
        ]
      : "";

  const nomeCivil =
    colunas[campo("Nome civil completo")] !== undefined
      ? linhaOrigem[
          colunas[campo("Nome civil completo")]
        ]
      : "";

  const nome =
    nomeReligioso || nomeCivil;

  const chegada =
    colunas[campo("Previsão de Chegada")] !== undefined
      ? linhaOrigem[
          colunas[campo("Previsão de Chegada")]
        ]
      : null;


  // --------------------------------------------------------------
  // Procura a pessoa correspondente na lista.
  // --------------------------------------------------------------

  for (let i = 0; i < lista.length; i++) {

    const hospede =
      lista[i];

    if (
      hospede.nome === nome &&
      (
        !chegada ||
        hospede.chegada.getTime() ===
        chegada.getTime()
      )
    ) {

      switch (indice) {

        case 0:
          hospede.nome = texto;
          break;

        case 1:
          hospede.chegada = texto;
          break;

        case 2:
          hospede.partida = texto;
          break;

        case 3:
          hospede.motivo = texto;
          break;

      }

      break;

    }

  }

}


// ================================================================
// CONVERTE LETRA DE COLUNA EM NÚMERO
// ================================================================

function converterLetraParaNumero(letra) {

  letra =
    String(letra)
      .trim()
      .toUpperCase();

  if (!/^[A-Z]+$/.test(letra)) {
    return null;
  }

  let numero = 0;

  for (let i = 0; i < letra.length; i++) {

    numero =
      numero * 26 +
      (
        letra.charCodeAt(i) -
        64
      );

  }

  return numero;

}

// ============================================================
// ARQUIVO: Manutenção.gs
// ============================================================


function gerarRecursoImagem() {

  const id = "1b8SzTrTFPaW9TWF9r__anLNhWUgP21U_";

  const blob = DriveApp.getFileById(id).getBlob();

  const base64 =
    Utilities.base64Encode(blob.getBytes());

  const codigo =
`const Recursos = {

  imagemPadrao() {
    return "data:${blob.getContentType()};base64,${base64}";
  }

};`;

  DriveApp.createFile(
    "RecursosGerado.gs",
    codigo,
    MimeType.PLAIN_TEXT
  );

  SpreadsheetApp.getUi().alert(
    "Arquivo RecursosGerado.gs criado no seu Drive."
  );

}

// ============================================================
// ARQUIVO: Interface.gs
// ============================================================


function mostrarTelaChegadas() {

  const template =
    HtmlService.createTemplateFromFile("TelaAlce");

  template.imagemAlce =
    "https://drive.google.com/uc?export=view&id=1fdu7KZqGww3indzRqfPVpguZG0sLfXhm";

  template.titulo = "Chegadas";

  template.mensagem =
    "Bom dia, irmão.<br><br>Vamos trabalhar com as chegadas?";

  const html =
    template
      .evaluate()
      .setWidth(520)
      .setHeight(500);

  SpreadsheetApp.getUi()
    .showModalDialog(html, "ALCE");

}

// ============================================================
// ARQUIVO: Recursos.gs
// ============================================================

// Arquivo atualmente vazio.


// ============================================================
// NEXUS — ADMINISTRAÇÃO DE SOLICITAÇÕES
// ============================================================
// A fila é alimentada pela aba "Solicitação de Hospedagem".
// As respostas do formulário nunca são regravadas. Os comandos
// virtuais são aplicados apenas à cópia lida pelo Nexus.
// O Status é a única célula que esta operação modifica.
// ============================================================

const NEXUS_STATUS_VALIDOS = [
  "Confirmado",
  "Cancelado",
  "Em andamento",
  "Concluído",
  "Neutro"
];

function nexusNormalizarValorAssinatura(valor) {
  if (valor instanceof Date) {
    return { tipo: "data", valor: valor.getTime() };
  }
  if (valor === null || valor === undefined) {
    return { tipo: "nulo", valor: "" };
  }
  return { tipo: typeof valor, valor: valor };
}

function nexusAssinaturaLinha(linha, nomeAba) {
  const conteudo = JSON.stringify({
    aba: String(nomeAba || ""),
    linha: linha.map(nexusNormalizarValorAssinatura)
  });
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    conteudo,
    Utilities.Charset.UTF_8
  );
  return Utilities.base64EncodeWebSafe(digest);
}

function nexusValorParaInterface(valor) {
  if (valor instanceof Date && !isNaN(valor.getTime())) {
    return Utilities.formatDate(
      valor,
      Session.getScriptTimeZone(),
      "dd/MM/yyyy HH:mm"
    );
  }
  if (valor === null || valor === undefined) return "";
  return String(valor);
}

/**
 * Devolve solicitações ainda abertas para avaliação.
 * Exibe todos os campos do formulário (antes da coluna Status),
 * mas nunca exibe as colunas que contêm comandos de modificação.
 */
function obterSolicitacoesPendentesNexus() {
  exigirPermissaoNexus_("consultar_solicitacoes");

  const planilha = SpreadsheetApp.getActiveSpreadsheet();
  const pendentes = [];
  const dadosAbas = lerFontesRegistrosNexus_(planilha);

  const colunasData = obterIndicesColunasDataNexus_(
    dadosAbas.map(function(item) {
      return item.dados && item.dados.length ? item.dados[0] : [];
    })
  );

  dadosAbas.forEach(function(itemAba) {
    const nomeAba = itemAba.nomeAba;
    const aba = itemAba.aba;
    const dados = itemAba.dados;
    if (!dados || dados.length < 2) return;

    const cabecalho = dados[0];
    const colunas = localizarColunas(cabecalho);
    const indiceStatus = colunas[campo("Status")];
    if (indiceStatus === undefined) {
      throw new Error('A coluna "Status" não foi encontrada na aba "' + nomeAba + '".');
    }

    for (let i = 1; i < dados.length; i++) {
      const linhaOriginal = dados[i];

      // A primeira coluna contém o carimbo de data e hora.
      // Sem esse valor, a linha não representa uma resposta de formulário.
      const carimbo = linhaOriginal[0];
      if (carimbo === "" || carimbo === null || carimbo === undefined ||
          String(carimbo).trim() === "") {
        continue;
      }

      // Somente registros cujo Status esteja realmente vazio aguardam avaliação.
      const statusOriginal = linhaOriginal[indiceStatus];
      if (statusOriginal !== "" && statusOriginal !== null &&
          statusOriginal !== undefined && String(statusOriginal).trim() !== "") {
        continue;
      }

      // Aplicam-se os comandos virtuais apenas à cópia lida pelo Nexus.
      const registro = criarRegistroAtualizado(linhaOriginal, indiceStatus, colunasData);
      if (!registro) continue;

      const campos = [];
      for (let c = 0; c < indiceStatus; c++) {
        const titulo = String(cabecalho[c] || "").trim();
        if (!titulo) continue;
        campos.push({
          nome: titulo,
          valor: nexusValorParaInterface(registro.linha[c])
        });
      }

      pendentes.push({
        assinatura: nexusAssinaturaLinha(linhaOriginal, nomeAba),
        origem: nomeAba,
        status: "",
        campos: campos
      });
    }
  });

  return pendentes;
}

/**
 * Atualiza exclusivamente a célula Status da solicitação indicada.
 * A assinatura da linha é conferida novamente sob bloqueio; assim,
 * se a linha foi alterada enquanto a tela estava aberta, a gravação
 * é recusada em vez de atingir outro hóspede.
 */
function atualizarStatusSolicitacaoNexus(assinatura, novoStatus) {
  exigirPermissaoNexus_("atualizar_status");

  const status = String(novoStatus || "").trim();
  if (!NEXUS_STATUS_VALIDOS.includes(status)) {
    throw new Error("Status inválido. Escolha uma das opções disponíveis.");
  }
  if (!assinatura) {
    throw new Error("Não foi possível identificar o registro. Atualize a lista.");
  }

  const bloqueio = LockService.getScriptLock();
  bloqueio.waitLock(10000);
  try {
    const planilha = SpreadsheetApp.getActiveSpreadsheet();
    const correspondencias = [];
    lerFontesRegistrosNexus_(planilha).forEach(function(fonte) {
      const {aba, nomeAba, dados} = fonte;
      if (!dados || dados.length < 2) return;

      const colunas = localizarColunas(dados[0]);
      const indiceStatus = colunas[campo("Status")];
      if (indiceStatus === undefined) {
        throw new Error('A coluna "Status" não foi encontrada na aba "' + nomeAba + '".');
      }

      for (let i = 1; i < dados.length; i++) {
        const linha = dados[i];
        const carimbo = linha[0];
        if (carimbo === "" || carimbo === null || carimbo === undefined ||
            String(carimbo).trim() === "") {
          continue;
        }

        if (nexusAssinaturaLinha(linha, nomeAba) === assinatura) {
          correspondencias.push({
            aba: aba,
            nomeAba: nomeAba,
            numeroLinha: i + 1,
            indiceStatus: indiceStatus,
            statusAtual: linha[indiceStatus]
          });
        }
      }
    });

    if (correspondencias.length !== 1) {
      throw new Error(
        correspondencias.length === 0
          ? "O registro foi modificado ou movido desde a consulta. Atualize a lista antes de tentar novamente."
          : "Foram encontrados registros idênticos. Por segurança, o Nexus não alterou nenhum deles."
      );
    }

    const alvo = correspondencias[0];
    if (alvo.statusAtual !== "" && alvo.statusAtual !== null &&
        alvo.statusAtual !== undefined && String(alvo.statusAtual).trim() !== "") {
      throw new Error("Este registro já recebeu um Status. Atualize a lista.");
    }

    // ÚNICA escrita desta operação: uma célula na coluna Status da aba de origem.
    alvo.aba.getRange(alvo.numeroLinha, alvo.indiceStatus + 1).setValue(status);
    SpreadsheetApp.flush();

    return {
      sucesso: true,
      status: status,
      origem: alvo.nomeAba
    };
  } finally {
    bloqueio.releaseLock();
  }
}

// ============================================================
// NEXUS — CONSULTA E DUPLICIDADES DE CADASTROS
// ============================================================

const NEXUS_FONTES_REGISTROS = {
  cadastros: {formulario: "Cadastro de Hóspedes", manual: "Cadastros Manuais", permissao: "consultar_cadastros"},
  solicitacoes: {formulario: "Solicitação de Hospedagem", manual: "Solicitações Manuais", permissao: "consultar_solicitacoes"}
};

function configRegistrosNexus_(tipo) {
  if (tipo !== "cadastros" && tipo !== "solicitacoes") throw new Error("Tipo de registro inválido.");
  return NEXUS_FONTES_REGISTROS[tipo];
}

function lerFontesRegistrosNexus_(planilha) {
  const fontes = [];
  Object.keys(NEXUS_FONTES_REGISTROS).forEach(tipo => {
    const config = configRegistrosNexus_(tipo);
    const original = planilha.getSheetByName(config.formulario);
    if (!original) throw new Error('A aba "' + config.formulario + '" não foi encontrada.');
    const dados = original.getDataRange().getValues();
    const cabecalho = dados[0] || [];
    const indiceStatus = localizarColunas(cabecalho)[campo("Status")];
    if (indiceStatus === undefined || indiceStatus < 1) {
      throw new Error('A coluna Status não foi encontrada na aba "' + config.formulario + '".');
    }
    const esquema = cabecalho.slice(0, indiceStatus + 1).map(campo);
    fontes.push({tipo, nomeAba: config.formulario, aba: original, dados, indiceStatus, manual: false});
    const manual = planilha.getSheetByName(config.manual);
    if (!manual) return;
    const dadosManuais = manual.getDataRange().getValues();
    const cabecalhoManual = dadosManuais[0] || [];
    if (JSON.stringify(cabecalhoManual.slice(0, indiceStatus + 1).map(campo)) !== JSON.stringify(esquema)) {
      throw new Error('Os cabeçalhos de "' + config.manual + '" não correspondem aos de "' + config.formulario + '".');
    }
    fontes.push({tipo, nomeAba: config.manual, aba: manual, dados: dadosManuais, indiceStatus, manual: true});
  });
  return fontes;
}

function juntarDadosRegistrosNexus_(fontes, tipo) {
  const selecionadas = fontes.filter(f => f.tipo === tipo);
  const original = selecionadas[0];
  return [original.dados[0]].concat(...selecionadas.map(f => f.dados.slice(1)));
}

function podeOperacaoNexus_(operacao) {
  try {
    exigirPermissaoNexus_(operacao);
    return true;
  } catch (erro) {
    return false;
  }
}

function indiceParaLetraNexus_(indice) {
  let numero = indice + 1;
  let letra = "";
  while (numero > 0) {
    numero--;
    letra = String.fromCharCode(65 + numero % 26) + letra;
    numero = Math.floor(numero / 26);
  }
  return letra;
}

function normalizarCpfCadastroNexus_(valor) {
  if (typeof valor === "number") {
    if (!Number.isSafeInteger(valor) || valor < 0 || valor > 99999999999) return "";
    valor = String(valor).padStart(11, "0");
  }
  const texto = String(valor == null ? "" : valor).trim();
  if (!/^[\d.\s-]+$/.test(texto)) return "";
  const cpf = texto.replace(/\D/g, "");
  return /^\d{11}$/.test(cpf) && !/^(\d)\1{10}$/.test(cpf) ? cpf : "";
}

function cadastroValidoNexus_(status) {
  const normalizado = String(status || "").trim().toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return normalizado === "confirmado" || normalizado === "concluido";
}

function camposRegistroNexus_(cabecalho, indiceStatus, linha) {
  const campos = [];
  const colunasData = obterIndicesColunasDataNexus_([cabecalho]);
  for (let c = 0; c < indiceStatus; c++) {
    const nome = String(cabecalho[c] || "").trim();
    if (nome) campos.push({
      nome: nome, coluna: c, valor: linha ? nexusValorParaInterface(linha[c]) : "",
      editavel: c > 0, data: colunasData.has(c)
    });
  }
  return campos;
}

function lerRegistrosGerenciadosNexus_(tipo) {
  configRegistrosNexus_(tipo);
  const fontes = lerFontesRegistrosNexus_(SpreadsheetApp.getActiveSpreadsheet());
  const colunasData = obterIndicesColunasDataNexus_(fontes.map(f => f.dados[0]));
  const registros = [];
  const validosPorCpf = new Map();
  const fontesTipo = fontes.filter(f => f.tipo === tipo);
  for (const fonte of fontesTipo) {
    const {dados, indiceStatus, nomeAba, manual} = fonte;
    const cabecalho = dados[0];
    const colunas = localizarColunas(cabecalho);
    const indiceCpf = colunas[campo("CPF")];
    if (indiceCpf === undefined) throw new Error('A coluna CPF não foi encontrada em "' + nomeAba + '".');
    const esquema = nexusAssinaturaLinha(cabecalho.slice(0, indiceStatus + 1), tipo);
    for (let i = 1; i < dados.length; i++) {
      const original = dados[i];
      if (original[0] == null || String(original[0]).trim() === "") continue;
      const registro = criarRegistroAtualizado(original, indiceStatus, colunasData);
      if (!registro) continue;
      const linha = registro.linha;
      const cpf = normalizarCpfCadastroNexus_(linha[indiceCpf]);
      const status = String(original[indiceStatus] == null ? "" : original[indiceStatus]).trim();
      const civil = nexusValorParaInterface(linha[colunas[campo(tipo === "cadastros" ? "Nome civil completo" : "Nome")]]);
      const religioso = nexusValorParaInterface(linha[colunas[campo("Nome religioso")]]);
      const item = {
        numeroLinha: i + 1, assinatura: nexusAssinaturaLinha(original, nomeAba),
        origem: nomeAba, manual: manual, cpf: cpf, cpfExibicao: nexusValorParaInterface(linha[indiceCpf]),
        nomeCivil: civil, nomeReligioso: religioso, status: status,
        campos: camposRegistroNexus_(cabecalho, indiceStatus, linha),
        esquema: esquema, fonte: fonte
      };
      registros.push(item);
      if (tipo === "cadastros" && cpf && cadastroValidoNexus_(status)) {
        validosPorCpf.set(cpf, (validosPorCpf.get(cpf) || 0) + 1);
      }
    }
  }
  registros.forEach(item => {
    item.duplicado = tipo === "cadastros" && cadastroValidoNexus_(item.status) && !!item.cpf &&
      (validosPorCpf.get(item.cpf) || 0) > 1;
  });
  const modelo = fontesTipo[0];
  return {
    modelo: modelo, registros: registros,
    esquema: nexusAssinaturaLinha(modelo.dados[0].slice(0, modelo.indiceStatus + 1), tipo)
  };
}

function consultarRegistrosNexus(tipo) {
  const config = configRegistrosNexus_(tipo);
  exigirPermissaoNexus_(config.permissao);
  const dados = lerRegistrosGerenciadosNexus_(tipo);
  return {
    podeAlterar: podeOperacaoNexus_("atualizar_status"),
    podeEditar: podeOperacaoNexus_("editar_registros"),
    podeAdicionar: podeOperacaoNexus_("adicionar_registros"),
    esquema: dados.esquema,
    camposNovo: camposRegistroNexus_(dados.modelo.dados[0], dados.modelo.indiceStatus, null)
      .filter(c => c.editavel),
    registros: dados.registros.map(({numeroLinha, fonte, ...item}) => item)
  };
}

function localizarRegistroGerenciadoNexus_(tipo, assinatura) {
  if (typeof assinatura !== "string" || !assinatura) throw new Error("Registro inválido. Atualize a consulta.");
  const candidatos = lerRegistrosGerenciadosNexus_(tipo).registros.filter(item => item.assinatura === assinatura);
  if (candidatos.length !== 1) {
    throw new Error("O registro foi alterado ou não pode ser identificado de forma inequívoca. Atualize a consulta.");
  }
  return candidatos[0];
}

function atualizarStatusCadastroNexus(assinatura, novoStatus) {
  return atualizarStatusCadastroInternoNexus_(assinatura, novoStatus, false);
}

function atualizarStatusCadastroDuplicadoNexus(assinatura, novoStatus) {
  return atualizarStatusCadastroInternoNexus_(assinatura, novoStatus, true);
}

function atualizarStatusCadastroInternoNexus_(assinatura, novoStatus, somenteDuplicado) {
  exigirPermissaoNexus_("consultar_cadastros");
  exigirPermissaoNexus_("atualizar_status");
  const status = String(novoStatus || "").trim();
  if (!NEXUS_STATUS_VALIDOS.includes(status)) throw new Error("Status inválido.");
  const bloqueio = LockService.getScriptLock();
  bloqueio.waitLock(10000);
  try {
    const alvo = localizarRegistroGerenciadoNexus_("cadastros", assinatura);
    if (somenteDuplicado && !alvo.duplicado) throw new Error("O cadastro não está mais duplicado. Atualize a consulta.");
    if (alvo.status !== status) {
      alvo.fonte.aba.getRange(alvo.numeroLinha, alvo.fonte.indiceStatus + 1).setValue(status);
      SpreadsheetApp.flush();
    }
    return {sucesso: true, status: status, origem: alvo.origem};
  } finally {
    bloqueio.releaseLock();
  }
}

function validarValoresRegistrosNexus_(campos, valores) {
  if (!Array.isArray(valores) || valores.length > campos.length) throw new Error("Campos inválidos.");
  const permitidos = new Map(campos.filter(c => c.editavel).map(c => [c.coluna, c]));
  const recebidos = new Set();
  return valores.map(item => {
    if (!item || !Number.isInteger(item.coluna) || typeof item.valor !== "string" ||
        !permitidos.has(item.coluna) || recebidos.has(item.coluna)) {
      throw new Error("Campo inválido ou repetido.");
    }
    recebidos.add(item.coluna);
    const campo = permitidos.get(item.coluna);
    const valor = item.valor.trim();
    if (valor.length > 49000) throw new Error("Valor muito longo no campo " + campo.nome + ".");
    if (campo.data && valor && !converterTextoParaData(valor)) {
      throw new Error("Data inválida no campo " + campo.nome + ". Use DD/MM/AAAA.");
    }
    return {campo, valor};
  });
}

function editarRegistroNexus(tipo, assinatura, esquema, alteracoes) {
  exigirPermissaoNexus_(configRegistrosNexus_(tipo).permissao);
  exigirPermissaoNexus_("editar_registros");
  const bloqueio = LockService.getScriptLock();
  bloqueio.waitLock(10000);
  try {
    const alvo = localizarRegistroGerenciadoNexus_(tipo, assinatura);
    if (alvo.esquema !== esquema) throw new Error("Os campos foram alterados. Atualize a consulta.");
    const valores = validarValoresRegistrosNexus_(alvo.campos, alteracoes);
    const comandos = valores.filter(v => v.valor !== String(v.campo.valor || "").trim())
      .map(v => indiceParaLetraNexus_(v.campo.coluna) + ". " + v.valor);
    if (!comandos.length) return {sucesso: true, quantidade: 0};
    const aba = alvo.fonte.aba;
    const indiceStatus = alvo.fonte.indiceStatus;
    const faixa = aba.getRange(alvo.numeroLinha, 1, 1, aba.getLastColumn());
    const linha = faixa.getValues()[0];
    const formulas = faixa.getFormulas()[0];
    if (nexusAssinaturaLinha(linha, alvo.origem) !== assinatura) {
      throw new Error("O registro foi alterado. Atualize a consulta.");
    }
    // Anexa depois do último conteúdo ou fórmula da linha, preservando inclusive comandos anteriores.
    let ultima = indiceStatus;
    for (let c = indiceStatus + 1; c < linha.length; c++) {
      if (formulas[c] || (linha[c] !== "" && linha[c] != null)) ultima = c;
    }
    const primeira = ultima + 2;
    const necessarias = primeira + comandos.length - 1;
    const maxColunas = aba.getMaxColumns();
    if (necessarias > maxColunas) aba.insertColumnsAfter(maxColunas, necessarias - maxColunas);
    aba.getRange(alvo.numeroLinha, primeira, 1, comandos.length).setValues([comandos]);
    SpreadsheetApp.flush();
    return {sucesso: true, quantidade: comandos.length};
  } finally {
    bloqueio.releaseLock();
  }
}

function criarRegistroManualNexus(tipo, esquema, valores, novoStatus) {
  const config = configRegistrosNexus_(tipo);
  exigirPermissaoNexus_(config.permissao);
  exigirPermissaoNexus_("adicionar_registros");
  const status = String(novoStatus || "").trim();
  if (status) {
    exigirPermissaoNexus_("atualizar_status");
    if (!NEXUS_STATUS_VALIDOS.includes(status)) throw new Error("Status inválido.");
  }
  const bloqueio = LockService.getScriptLock();
  bloqueio.waitLock(10000);
  try {
    const dados = lerRegistrosGerenciadosNexus_(tipo);
    if (dados.esquema !== esquema) throw new Error("Os campos foram alterados. Atualize a consulta.");
    const modelo = dados.modelo;
    const cabecalho = modelo.dados[0].slice(0, modelo.indiceStatus + 1);
    const campos = camposRegistroNexus_(cabecalho, modelo.indiceStatus, null);
    const recebidos = validarValoresRegistrosNexus_(campos, valores);
    const linha = Array(cabecalho.length).fill("");
    linha[0] = new Date();
    linha[modelo.indiceStatus] = status;
    recebidos.forEach(v => {
      // A planilha deve receber texto literal, nunca fórmulas introduzidas por um formulário.
      linha[v.campo.coluna] = v.campo.data && v.valor
        ? converterTextoParaData(v.valor)
        : (/^[=']/.test(v.valor) ? "'" + v.valor : v.valor);
    });
    const colunas = localizarColunas(cabecalho);
    const camposIdentidade = ["CPF", "Nome", "Nome civil completo", "Nome religioso"];
    if (!camposIdentidade.some(nome => String(linha[colunas[campo(nome)]] || "").trim())) {
      throw new Error("Informe pelo menos o nome ou CPF do hóspede.");
    }
    const planilha = SpreadsheetApp.getActiveSpreadsheet();
    let aba = planilha.getSheetByName(config.manual);
    if (!aba) {
      aba = planilha.insertSheet(config.manual);
      if (cabecalho.length > aba.getMaxColumns()) {
        aba.insertColumnsAfter(aba.getMaxColumns(), cabecalho.length - aba.getMaxColumns());
      }
      aba.getRange(1, 1, 1, cabecalho.length).setValues([cabecalho]);
    }
    const numeroLinha = aba.getLastRow() + 1;
    if (numeroLinha > aba.getMaxRows()) aba.insertRowsAfter(aba.getMaxRows(), numeroLinha - aba.getMaxRows());
    // Campos de texto, em especial CPF e telefone, devem conservar zeros iniciais.
    const intervalo = aba.getRange(numeroLinha, 1, 1, linha.length);
    const formatos = linha.map((v,i) => v instanceof Date ? (i === 0 ? "dd/mm/yyyy hh:mm:ss" : "dd/mm/yyyy hh:mm") : "@");
    intervalo.setNumberFormats([formatos]);
    intervalo.setValues([linha]);
    SpreadsheetApp.flush();
    return {sucesso: true, origem: config.manual, status: status};
  } finally {
    bloqueio.releaseLock();
  }
}

/**
 * Verifica a autorização no cadastro central de acessos.
 * A identidade vem exclusivamente da sessão Google no servidor.
 * O sufixo "_" impede a chamada direta pelo cliente via google.script.run.
 */
// ============================================================
// ABASTECIMENTO DA HOSPEDARIA — CONSULTA DE CONSUMO
// ============================================================
const NEXUS_ABASTECIMENTO_ABA = "Abastecimento";
const NEXUS_ABASTECIMENTO_CABECALHO = [
  "Data inicial", "Data final", "Item", "Categoria", "Quantidade",
  "Unidade", "Observações", "Fonte"
];

function obterAbaAbastecimentoNexus_(planilha, inicializar) {
  let aba = planilha.getSheetByName(NEXUS_ABASTECIMENTO_ABA);
  if (aba && aba.getLastRow() > 0) return aba;
  if (!inicializar) return null;

  // Somente a Hospedaria pode inicializar a infraestrutura.
  exigirAdminNexus_();
  const bloqueio = LockService.getScriptLock();
  bloqueio.waitLock(10000);
  try {
    aba = planilha.getSheetByName(NEXUS_ABASTECIMENTO_ABA);
    if (!aba) aba = planilha.insertSheet(NEXUS_ABASTECIMENTO_ABA);
    if (aba.getLastRow() === 0) {
      const total = NEXUS_ABASTECIMENTO_CABECALHO.length;
      if (aba.getMaxColumns() < total) {
        aba.insertColumnsAfter(aba.getMaxColumns(), total - aba.getMaxColumns());
      }
      aba.getRange(1, 1, 1, total).setValues([NEXUS_ABASTECIMENTO_CABECALHO]);
      aba.getRange(1, 1, 1, total).setFontWeight("bold");
      aba.setFrozenRows(1);
      SpreadsheetApp.flush();
    }
    return aba;
  } finally {
    bloqueio.releaseLock();
  }
}

function consultarAbastecimentoNexus() {
  const email = exigirPermissaoNexus_("consultar_abastecimento");
  const planilha = SpreadsheetApp.getActiveSpreadsheet();
  if (!planilha) throw new Error("A planilha do Nexus não está disponível.");
  const aba = obterAbaAbastecimentoNexus_(planilha, email === NEXUS_ADMIN_EMAIL);
  const cabecalho = NEXUS_ABASTECIMENTO_CABECALHO;
  if (!aba) return {preparada: false, cabecalho: cabecalho, registros: []};

  // Não sobrescreve uma aba preexistente com estrutura diferente.
  const atual = aba.getRange(1, 1, 1, cabecalho.length).getDisplayValues()[0];
  if (!cabecalho.every((titulo, i) => String(atual[i] || "").trim() === titulo)) {
    throw new Error("A estrutura da aba Abastecimento não corresponde ao esquema previsto. Nenhum dado foi alterado.");
  }
  const total = aba.getLastRow() - 1;
  const registros = total > 0
    ? aba.getRange(2, 1, total, cabecalho.length).getDisplayValues()
        .filter(linha => linha.some(valor => String(valor || "").trim()))
    : [];
  return {preparada: true, cabecalho: cabecalho, registros: registros};
}

const NEXUS_ADMIN_EMAIL = "hospedaria@mosteirodasantacruz.org.br";
const NEXUS_OPERACOES_PERMISSAO = [
  "consultar_chegadas",
  "consultar_solicitacoes",
  "consultar_cadastros",
  "editar_registros",
  "adicionar_registros",
  "consultar_abastecimento",
  "atualizar_status"
];

function emailNexus_() {
  return String(Session.getActiveUser().getEmail() || "").trim().toLowerCase();
}

function exigirAdminNexus_() {
  const email = emailNexus_();
  if (!email || email !== NEXUS_ADMIN_EMAIL) {
    throw new Error("Acesso negado. Somente a Hospedaria pode administrar as permissões do Nexus.");
  }
  return email;
}

function obterAbaPermissoesNexus_() {
  const ss = SpreadsheetApp.openById("1tT8PRv3VBEjL7Jp_1dUcDPqQ3BtdplYLigG3bT2DZL8");
  const aba = ss.getSheetByName("Permissoes");
  if (!aba) throw new Error("A aba Permissoes não foi encontrada.");
  return aba;
}

function listarPermissoesNexus() {
  exigirAdminNexus_();
  const aba = obterAbaPermissoesNexus_();
  const ultimaColuna = aba.getLastColumn();
  const ultimaLinha = aba.getLastRow();
  const cabecalhos = ultimaColuna ? aba.getRange(1,1,1,ultimaColuna).getDisplayValues()[0] : [];
  return NEXUS_OPERACOES_PERMISSAO.map(operacao => {
    const idx = cabecalhos.findIndex(h => String(h || "").trim() === operacao);
    const emails = idx < 0 || ultimaLinha < 2 ? [] :
      aba.getRange(2,idx+1,ultimaLinha-1,1).getDisplayValues()
        .map(r => String(r[0] || "").trim().toLowerCase()).filter(Boolean);
    if (!emails.includes(NEXUS_ADMIN_EMAIL)) emails.unshift(NEXUS_ADMIN_EMAIL);
    return {operacao:operacao,emails:emails};
  });
}

function salvarPermissaoNexus(operacao, emailInformado, autorizado) {
  exigirAdminNexus_();
  const op = String(operacao || "").trim();
  const email = String(emailInformado || "").trim().toLowerCase();
  if (!NEXUS_OPERACOES_PERMISSAO.includes(op)) throw new Error("Operação inválida.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Informe um e-mail válido.");
  if (email === NEXUS_ADMIN_EMAIL && autorizado !== true) throw new Error("A permissão da Hospedaria não pode ser removida.");
  const bloqueio = LockService.getScriptLock();
  bloqueio.waitLock(10000);
  try {
    const aba = obterAbaPermissoesNexus_();
    const ultimaColuna = aba.getLastColumn();
    const cabecalhos = ultimaColuna ? aba.getRange(1,1,1,ultimaColuna).getDisplayValues()[0] : [];
    let idx = cabecalhos.findIndex(h => String(h || "").trim() === op);
    if (idx < 0 && ["consultar_cadastros", "editar_registros", "adicionar_registros", "consultar_abastecimento"].includes(op) && autorizado === true) {
      // Cria a nova coluna somente na primeira concessão administrativa.
      idx = ultimaColuna;
      if (idx + 1 > aba.getMaxColumns()) aba.insertColumnsAfter(aba.getMaxColumns(), 1);
      aba.getRange(1, idx + 1).setValue(op);
    }
    if (idx < 0) throw new Error("A coluna da operação não existe na aba Permissoes.");
    const ultima = Math.max(aba.getLastRow(),2);
    const valores = aba.getRange(2,idx+1,ultima-1,1).getDisplayValues().map(r=>String(r[0]||"").trim().toLowerCase());
    const pos = valores.indexOf(email);
    if (autorizado === true && pos < 0) {
      const vazio = valores.findIndex(v=>!v);
      const linha = vazio >= 0 ? vazio+2 : aba.getLastRow()+1;
      aba.getRange(linha,idx+1).setValue(email);
    } else if (autorizado !== true && pos >= 0) {
      aba.getRange(pos+2,idx+1).clearContent();
    }
    SpreadsheetApp.flush();
    return {ok:true};
  } finally {
    bloqueio.releaseLock();
  }
}

function exigirPermissaoNexus_(operacao) {
  const email = String(
    Session.getActiveUser().getEmail() || ""
  ).trim().toLowerCase();

  if (email === NEXUS_ADMIN_EMAIL) return email;

  if (!email) {
    throw new Error(
      "Acesso negado: não foi possível identificar sua conta Google."
    );
  }

  const planilhaAcessos = SpreadsheetApp.openById(
    "1tT8PRv3VBEjL7Jp_1dUcDPqQ3BtdplYLigG3bT2DZL8"
  );

  const aba = planilhaAcessos.getSheetByName("Permissoes");

  if (!aba) {
    throw new Error(
      "O controle de acessos está indisponível. Contate o responsável pelo Nexus."
    );
  }

  const ultimaColuna = aba.getLastColumn();
  const ultimaLinha = aba.getLastRow();

  if (ultimaColuna < 1 || ultimaLinha < 2) {
    throw new Error(
      "Acesso negado: sua conta não está autorizada para esta operação."
    );
  }

  const cabecalhos = aba
    .getRange(1, 1, 1, ultimaColuna)
    .getDisplayValues()[0];

  const indiceOperacao = cabecalhos.findIndex(function(cabecalho) {
    return String(cabecalho || "").trim() === operacao;
  });

  if (indiceOperacao < 0) {
    throw new Error(
      "Acesso negado: sua conta não está autorizada para esta operação."
    );
  }

  const emailsAutorizados = aba
    .getRange(2, indiceOperacao + 1, ultimaLinha - 1, 1)
    .getDisplayValues()
    .map(function(linha) {
      return String(linha[0] || "").trim().toLowerCase();
    });

  if (!emailsAutorizados.includes(email)) {
    throw new Error(
      "Acesso negado: sua conta não está autorizada para esta operação."
    );
  }

  return email;
}






// ============================================================
// QUARTOS — CADASTRO COMPLETO E CONTROLE MANUAL
// ============================================================

const NEXUS_QUARTOS_CABECALHO = [
  "Área", "Bloco", "Código", "Cômodo", "Descrição",
  "Ocupada", "Previsão de saída", "Arrumada", "Ativa", "Atualizada em"
];

const NEXUS_CLAUSURA_COMODOS = [
  "Depósito da Sacristia", "Ir. Agostinho", "Sacristia", "Capítulo",
  "Ir. Alan", "Sala de Terços", "Refeitório", "Cozinha",
  "Dom João Batista", "Ir. Plácido", "Ir. Gabriel", "Biblioteca 1",
  "Enfermaria", "Anexo da Rouparia", "Rouparia", "Cela Pequena",
  "Dom André", "Tonsuras", "Ir. Romualdo", "Álvaro", "Frei Eliseu",
  "Ir. Roberto", "Ir. Elkin", "Cela", "Ir. Kevyn", "Cela",
  "Ir. Yuri", "Ir. Pio", "Ir. Bartolomeu", "Dom Prior",
  "Ir. Agostinho 2", "Escritório", "Depósito", "Ir. Marcel",
  "Ir. Bento", "Ir. Bernardo", "Ir. Geraldo", "Suíte", "Crianças"
];

function obterAbaQuartosNexus_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let aba = ss.getSheetByName("Hóspedes Atuais");
  if (!aba) aba = ss.insertSheet("Hóspedes Atuais");

  const ultimaLinha = aba.getLastRow();
  const largura = Math.max(aba.getLastColumn(), NEXUS_QUARTOS_CABECALHO.length);
  const cabecalho = aba.getRange(1, 1, 1, largura).getDisplayValues()[0];
  const atual = cabecalho.slice(0, NEXUS_QUARTOS_CABECALHO.length)
    .map(v => String(v || "").trim());

  const compativel = NEXUS_QUARTOS_CABECALHO.every((v, i) => atual[i] === v);
  const antigo = ["Área", "Cela", "Ocupante", "Previsão de saída", "Arrumada", "Atualizada em"]
    .every((v, i) => atual[i] === v);

  if (ultimaLinha > 1 && !compativel && !antigo) {
    throw new Error('A aba "Hóspedes Atuais" possui uma estrutura não reconhecida. Nenhum dado foi alterado.');
  }

  if (!compativel) {
    const antigos = ultimaLinha > 1
      ? aba.getRange(2, 1, ultimaLinha - 1, Math.max(6, largura)).getValues()
      : [];
    const preservadosHospedaria = new Map();
    if (antigo) {
      antigos.forEach(l => {
        if (String(l[0] || "").trim() === "Hospedaria") {
          preservadosHospedaria.set(String(l[1] || "").trim(), {
            descricao: String(l[2] || ""),
            partida: l[3] || "",
            arrumada: l[4] === true
          });
        }
      });
    }

    const linhas = [];
    for (let n = 1; n <= 6; n++) {
      const anterior = preservadosHospedaria.get(String(n)) || {};
      linhas.push([
        "Hospedaria", "Hospedaria", "H" + n, "Cela " + n,
        anterior.descricao || "", !!anterior.descricao,
        anterior.partida || "", anterior.arrumada === true, true, new Date()
      ]);
    }

    NEXUS_CLAUSURA_COMODOS.forEach((nome, i) => {
      const numero = i + 1;
      const bloco = numero <= 16 ? 1 : numero <= 21 ? 2 : numero <= 29 ? 3 : numero <= 38 ? 4 : 5;
      const ativo = [16, 23, 24, 25, 26, 38, 39].includes(numero);
      linhas.push([
        "Clausura", "Bloco " + bloco, "C" + String(numero).padStart(2, "0"),
        nome, "", false, "", false, ativo, new Date()
      ]);
    });

    aba.clearContents();
    aba.getRange(1, 1, 1, NEXUS_QUARTOS_CABECALHO.length)
      .setValues([NEXUS_QUARTOS_CABECALHO]);
    aba.getRange(2, 1, linhas.length, NEXUS_QUARTOS_CABECALHO.length).setValues(linhas);
    aba.getRange(2, 6, linhas.length, 1).insertCheckboxes();
    aba.getRange(2, 8, linhas.length, 2).insertCheckboxes();
    aba.setFrozenRows(1);
    aba.autoResizeColumns(1, NEXUS_QUARTOS_CABECALHO.length);
  } else {
    // Registros ausentes são acrescentados sem apagar ou redefinir dados existentes.
    const existentes = aba.getRange(2, 1, Math.max(ultimaLinha - 1, 1), 3).getDisplayValues();
    const chaves = new Set(existentes.map(l => String(l[2] || "").trim()).filter(Boolean));
    const novos = [];
    for (let n = 1; n <= 6; n++) {
      const codigo = "H" + n;
      if (!chaves.has(codigo)) novos.push(["Hospedaria","Hospedaria",codigo,"Cela " + n,"",false,"",false,true,new Date()]);
    }
    NEXUS_CLAUSURA_COMODOS.forEach((nome, i) => {
      const numero = i + 1, codigo = "C" + String(numero).padStart(2, "0");
      if (chaves.has(codigo)) return;
      const bloco = numero <= 16 ? 1 : numero <= 21 ? 2 : numero <= 29 ? 3 : numero <= 38 ? 4 : 5;
      novos.push(["Clausura","Bloco " + bloco,codigo,nome,"",false,"",false,[16,23,24,25,26,38,39].includes(numero),new Date()]);
    });
    if (novos.length) {
      const inicio = aba.getLastRow() + 1;
      aba.getRange(inicio,1,novos.length,NEXUS_QUARTOS_CABECALHO.length).setValues(novos);
      aba.getRange(inicio,6,novos.length,1).insertCheckboxes();
      aba.getRange(inicio,8,novos.length,2).insertCheckboxes();
    }
  }

  // Recupera a coluna Ativa das celas afetadas pela versão anterior,
  // sem alterar as que já possuem valor booleano válido.
  const ultimaAtual = aba.getLastRow();
  if (ultimaAtual >= 2) {
    const estadosAtuais = aba.getRange(2,3,ultimaAtual-1,7).getValues(); // C:I
    const ativosIniciais = new Set(["H1","H2","H3","H4","H5","H6","C16","C23","C24","C25","C26","C38","C39"]);
    estadosAtuais.forEach((l, i) => {
      if (typeof l[6] !== "boolean") {
        const codigo = String(l[0] || "").trim();
        aba.getRange(i + 2,9).setValue(ativosIniciais.has(codigo));
      }
    });
  }
  return aba;
}

function obterQuartosNexus() {
  const aba = obterAbaQuartosNexus_();
  const ultimaLinha = aba.getLastRow();
  if (ultimaLinha < 2) return [];
  return aba.getRange(2,1,ultimaLinha-1,NEXUS_QUARTOS_CABECALHO.length).getValues()
    .map(l => ({
      area:String(l[0] || ""),
      bloco:String(l[1] || ""),
      codigo:String(l[2] || ""),
      comodo:String(l[3] || ""),
      descricao:String(l[4] || ""),
      ocupada:l[5] === true || String(l[5]).toLowerCase() === "true",
      partida:l[6] instanceof Date ? Utilities.formatDate(l[6], Session.getScriptTimeZone(), "yyyy-MM-dd") : "",
      arrumada:l[7] === true || String(l[7]).toLowerCase() === "true",
      ativa:l[8] === true || String(l[8]).toLowerCase() === "true"
    }));
}

function renomearComodoNexus(dados) {
  exigirAdminNexus_();
  if (!dados || typeof dados !== "object") throw new Error("Dados do cômodo não foram recebidos.");
  const area = String(dados.area || "").trim();
  const codigo = String(dados.codigo || "").trim();
  const nome = String(dados.comodo || "").trim();
  if (!["Hospedaria","Clausura"].includes(area) || !codigo) throw new Error("Área ou identificação inválida.");
  if (!nome) throw new Error("Informe o nome do cômodo.");
  if (nome.length > 80) throw new Error("O nome do cômodo deve ter no máximo 80 caracteres.");

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const aba = obterAbaQuartosNexus_();
    const ultimaLinha = aba.getLastRow();
    if (ultimaLinha < 2) throw new Error("Nenhum cômodo foi encontrado.");
    const registros = aba.getRange(2,1,ultimaLinha-1,4).getDisplayValues();
    const idx = registros.findIndex(l => String(l[0]).trim() === area && String(l[2]).trim() === codigo);
    if (idx < 0) throw new Error("O cômodo selecionado não foi encontrado.");
    const linha = idx + 2;
    aba.getRange(linha,4).setValue(nome);
    aba.getRange(linha,10).setValue(new Date());
    return {sucesso:true, comodo:nome};
  } finally {
    lock.releaseLock();
  }
}

function salvarCelaNexus(dados) {
  exigirAdminNexus_();
  if (!dados || typeof dados !== "object") throw new Error("Dados do cômodo não foram recebidos.");

  const area = String(dados.area || "").trim();
  const codigo = String(dados.codigo || "").trim();
  const descricao = String(dados.descricao || "").trim();
  const nomeComodo = String(dados.comodo || "").trim();
  const ocupada = dados.ocupada === true;
  const arrumada = dados.arrumada === true;
  if (!["Hospedaria","Clausura"].includes(area) || !codigo) throw new Error("Área ou identificação inválida.");
  if (descricao.length > 300) throw new Error("A descrição deve ter no máximo 300 caracteres.");
  const semPrevisao = dados.semPrevisao === true;
  if (ocupada && !descricao) throw new Error("Informe a descrição (nome da pessoa).");
  if (ocupada && !dados.partida && !semPrevisao) {
    throw new Error("Informe a previsão de saída ou selecione Sem previsão.");
  }

  let partida = "";
  if (ocupada && dados.partida) {
    partida = new Date(String(dados.partida) + "T12:00:00");
    if (isNaN(partida.getTime())) throw new Error("A previsão de saída não é uma data válida.");
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const aba = obterAbaQuartosNexus_();
    const dadosAba = aba.getRange(2,1,Math.max(aba.getLastRow()-1,1),3).getDisplayValues();
    const idx = dadosAba.findIndex(l => String(l[0]).trim() === area && String(l[2]).trim() === codigo);
    if (idx < 0) throw new Error("O cômodo selecionado não foi encontrado.");
    const linha = idx + 2;
    const ativo = aba.getRange(linha,9).getValue() === true;
    if (!ativo) throw new Error("Este cômodo ainda não está ativo no Nexus.");
    if (nomeComodo) {
      if (nomeComodo.length > 80) throw new Error("O nome do cômodo deve ter no máximo 80 caracteres.");
      aba.getRange(linha,4).setValue(nomeComodo);
    }
    // E:H guardam descrição, ocupação, saída e arrumação.
    // A coluna I (Ativa) nunca deve ser sobrescrita durante uma edição.
    aba.getRange(linha,5,1,4).setValues([[
      descricao, ocupada, ocupada ? partida : "", ocupada ? false : arrumada
    ]]);
    // A data da alteração pertence exclusivamente à coluna J.
    aba.getRange(linha,10).setValue(new Date());
    return {sucesso:true};
  } finally {
    lock.releaseLock();
  }
}
