import { useState, useEffect, useMemo, useCallback } from 'react';

// ==========================================================
// CONFIG DA MARCA — MUDE SO AQUI PRA VIRAR OUTRA LOJA
// ==========================================================
const CONFIG = {
  nome: 'ChoppFerreira',
  subtitulo: 'Distribuidor de Chopp & Barril • Praça Seca (2 un.) + Matriz',
  emoji: '\u{1F6E2}\u{FE0F}',
  corPrimaria: '#B8860B',
  chaveMestra: 'CHOPPFERREIRA_2026',
  prefixoStorage: 'CHOPPFERREIRA_',
};

// ==========================================
// 1. TIPOS E INTERFACES
// ==========================================
export type Role = 'vendedor' | 'moderador' | 'admin';
export type TipoItem = 'produto' | 'servico';
export type MetodoPagamento = 'DINHEIRO' | 'CARTAO' | 'PIX' | 'FIADO';
export type StatusVenda = 'CONCLUIDA' | 'PENDENTE' | 'ESTORNADA';
export type StatusOS = 'ABERTA' | 'EM_ANDAMENTO' | 'PRONTA' | 'ENTREGUE' | 'CANCELADA';
export type TipoSalario = 'diaria' | 'semanal' | 'quinzenal' | 'mensal';

export interface OrdemServico {
  id: string;
  loja_id: string;
  operador: string;
  cliente: string;
  telefone: string;
  itemRecebido: string;
  descricaoProblema: string;
  valorOrcado: number;
  status: StatusOS;
  previsaoEntrega: string;
  criadoEm: string;
  atualizadoEm: string;
}

export interface Funcionario {
  id: string;
  codigo: string;
  nome: string;
  role: Role;
  ativo: boolean;
  criadoEm: string;
  // ---- RH / Folha (opcionais) ----
  tipoSalario?: TipoSalario;
  salarioBase?: number;
  comissaoPerc?: number; // 0 a 80, aceita quebrado (ex.: 12.5)
  bonificacao?: number;  // DH de bonificacao
  dividendo?: number;    // DH de dividendo
  metaVenda?: number;    // meta de venda mensal (R$) — progresso no Resumo do Turno
}

export interface Loja {
  id: string;
  nome: string;
}

export interface Fornecedor {
  id: string;
  nome: string;
  contato: string;
  prazoDias: number;
  criadoEm: string;
}

export interface Produto {
  id: string;
  loja_id: string;
  fornecedor_id: string;
  type: TipoItem;
  sku: string;
  nome: string;
  categoria?: string;
  codigoBarras?: string; // codigo de barras p/ leitor no caixa
  custo: number;
  preco: number;
  estoque: number;
  mediaVendaDiaria: number;
  criadoEm: string;
  imagem?: string;
}

export interface ItemVenda {
  id: string;
  nome: string;
  preco: number;
  custo: number;
  qtd: number;
  type: TipoItem;
  imagem?: string;
}

export interface Venda {
  id: string;
  loja_id: string;
  operador: string;
  itens: ItemVenda[];
  total: number;
  metodo: MetodoPagamento;
  horario: string;
  dataCompleta: string;
  status: StatusVenda;
  clienteNome?: string;
  clienteTelefone?: string;
  desconto?: number;   // desconto aplicado no ato (R$)
  descontoPerc?: number; // % de desconto aplicado
  acrescimo?: number;  // acrescimo/taxa extra aplicado no ato (R$)
}

export interface PagamentoFiado { id: string; data: string; valor: number; }

export interface Fiado {
  id: string;
  vendaId: string;
  loja_id: string;
  clienteNome: string;
  clienteTelefone?: string;
  valorTotal: number;
  pagamentos: PagamentoFiado[];
  quitado: boolean;
  criadoEm: string;
}

export type StatusBarril = 'estoque' | 'alugado' | 'vendido' | 'vazio_retornar';

export interface Barril {
  id: string;
  loja_id: string;
  numero: string;        // etiqueta fisica do barril
  lote: string;          // numero do lote — controle FIFO pra nao encalhar
  sabor: string;         // Pilsen / IPA / Puro Malte (editavel)
  litros: number;        // 30 / 50
  custo: number;
  precoVenda: number;
  dataRemessa: string;   // quando chegou
  validade: string;      // data de validade
  status: StatusBarril;
  obsConcorrencia?: string; // anotacao de preco da concorrencia (ex.: Fast Chopp)
  criadoEm: string;
}

export interface Locacao {
  id: string;
  loja_id: string;
  operador: string;
  cliente: string;
  telefone: string;
  tipo: 'chopeira_simples' | 'chopeira_completa' | 'barril' | 'combo';
  barrilIds: string[];   // barris levados
  valorDiaria: number;
  caucao: number;
  multaDia: number;      // multa por dia de atraso
  dataSaida: string;
  dataDevolucaoPrevista: string;
  dataDevolucaoReal?: string;
  valorFinal?: number;
  status: 'aberta' | 'devolvida' | 'atrasada';
  criadoEm: string;
}

export interface Orcamento {
  id: string;
  loja: string;
  operador: string;
  itens: ItemVenda[];
  total: number;
  data: string;
  validade: string;
}

export interface Servico {
  id: string;
  nome: string;
  preco: number;
}

export interface ResultadoIA {
  id: string;
  nome: string;
  mediaVendaDiaria: number;
  diasRestantes: number;
  statusCompra: string;
  nomeForn: string;
  prazoForn: number;
  estoque: number;
}

// ---- Cliente (CRM) ----
export interface Cliente {
  id: string;
  loja_id: string;
  nome: string;
  telefone: string;   // 8 a 14 digitos
  documento?: string; // CPF/CNPJ opcional
  observacao?: string;
  aniversario?: string; // AAAA-MM-DD (opcional)
  criadoEm: string;
}

// ---- Emissor da nota (dados editaveis) ----
export interface Emissor {
  cidade: string;
  razaoSocial: string;
  tipoDoc: 'CNPJ' | 'CPF';
  documento: string;
  dadosPagamento: string; // chave PIX / conta / instrucoes
}

// ---- RH: vale e ponto ----
export interface Vale {
  id: string;
  funcionarioId: string;
  funcionarioNome: string;
  loja_id: string;
  valor: number;
  motivo: string;
  data: string;
}

export interface RegistroPonto {
  id: string;
  funcionarioId: string;
  funcionarioNome: string;
  loja_id: string;
  tipo: 'ENTRADA' | 'SAIDA';
  horario: string;
}

// ---- Devolução / Troca ----
export interface Devolucao {
  id: string;
  vendaId: string;
  loja_id: string;
  operador: string;
  itens: { id: string; nome: string; qtd: number }[];
  valor: number;
  troca: boolean;
  motivo: string;
  data: string;
}

// ==========================================
// 2. UTILITÁRIOS E SEGURANÇA
// ==========================================
const CHAVE_MESTRA = CONFIG.chaveMestra;
const PREFIXO = CONFIG.prefixoStorage;

const xorCifrar = (texto: string, chave: string): string => {
  let resultado = '';
  for (let i = 0; i < texto.length; i++) {
    resultado += String.fromCharCode(texto.charCodeAt(i) ^ chave.charCodeAt(i % chave.length));
  }
  return btoa(unescape(encodeURIComponent(resultado)));
};

const xorDecifrar = (base64: string, chave: string): string => {
  try {
    const texto = decodeURIComponent(escape(atob(base64)));
    let resultado = '';
    for (let i = 0; i < texto.length; i++) {
      resultado += String.fromCharCode(texto.charCodeAt(i) ^ chave.charCodeAt(i % chave.length));
    }
    return resultado;
  } catch {
    return '';
  }
};

const obterDadosLocais = <T,>(chave: string, valorInicial: T): T => {
  if (typeof window === 'undefined') return valorInicial;
  try {
    const dadosCifrados = localStorage.getItem(PREFIXO + chave);
    if (!dadosCifrados) return valorInicial;
    const dadosDecifrados = xorDecifrar(dadosCifrados, CHAVE_MESTRA);
    return dadosDecifrados ? JSON.parse(dadosDecifrados) : valorInicial;
  } catch {
    return valorInicial;
  }
};

const salvarDadosLocais = <T,>(chave: string, valor: T): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PREFIXO + chave, xorCifrar(JSON.stringify(valor), CHAVE_MESTRA));
  } catch (e) {
    console.error(e);
  }
};

const sanitizar = (str: string): string =>
  str.replace(/[<>]/g, '').replace(/javascript:/gi, '').replace(/on\w+=/gi, '').trim().slice(0, 200);

// Telefone: aceita 8 a 14 digitos (futura integracao WhatsApp). Retorna so digitos ou null.
const validarTelefone = (t: string): string | null => {
  const d = (t || '').replace(/\D/g, '');
  return d.length >= 8 && d.length <= 14 ? d : null;
};

// Emissor padrao da nota (editavel e salvo em localStorage)
const EMISSOR_PADRAO: Emissor = {
  cidade: 'Rio de Janeiro',
  razaoSocial: CONFIG.nome,
  tipoDoc: 'CNPJ',
  documento: '',
  dadosPagamento: 'PIX: (informe sua chave)'
};

const calcularPrevisaoIA = (produtos: Produto[], fornecedores: Fornecedor[]): ResultadoIA[] => {
  return produtos
    .filter(p => p.type === 'produto')
    .map(p => {
      const fornecedor = fornecedores.find(f => f.id === p.fornecedor_id);
      const queimaDiaria = p.mediaVendaDiaria || 1.0;
      const diasRestantes = Math.max(0, Math.floor(p.estoque / queimaDiaria));
      const margemSegurancaDias = diasRestantes - (fornecedor?.prazoDias || 0);
      let statusCompra = '✅ SAUDÁVEL';
      if (margemSegurancaDias <= 0) statusCompra = '🚨 CRÍTICO: COMPRA IMEDIATA';
      else if (margemSegurancaDias <= 3) statusCompra = '⚠️ ALERTA: COMPRAR EM BREVE';
      return {
        id: p.id, nome: p.nome, mediaVendaDiaria: p.mediaVendaDiaria,
        diasRestantes, statusCompra,
        nomeForn: fornecedor?.nome || 'S/ Fornecedor',
        prazoForn: fornecedor?.prazoDias || 0, estoque: p.estoque
      };
    });
};

// ==========================================
// 2.1 CARREGADOR DE LIBS EXTERNAS (Excel/PDF via CDN, sob demanda)
// ==========================================
const carregarScript = (src: string, globalName: string): Promise<any> =>
  new Promise((resolve, reject) => {
    if (typeof window === 'undefined') return reject(new Error('sem window'));
    if ((window as any)[globalName]) return resolve((window as any)[globalName]);
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve((window as any)[globalName]);
    s.onerror = () => reject(new Error('Falha ao carregar ' + src));
    document.head.appendChild(s);
  });

const getXLSX = () => carregarScript('https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js', 'XLSX');
const getJsPDF = () => carregarScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', 'jspdf');

const useIsMobile = (breakpoint = 820): boolean => {
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth < breakpoint : false);
  useEffect(() => {
    const aoRedimensionar = () => setIsMobile(window.innerWidth < breakpoint);
    aoRedimensionar();
    window.addEventListener('resize', aoRedimensionar);
    return () => window.removeEventListener('resize', aoRedimensionar);
  }, [breakpoint]);
  return isMobile;
};

const baixarArquivo = (conteudo: BlobPart, nome: string, tipo: string) => {
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  URL.revokeObjectURL(url);
};

const carimbo = () => new Date().toISOString().slice(0, 10);

// ==========================================
// 2.2 NOTA FISCAL FORMAL EM PDF (para o cliente)
// ==========================================
const gerarNotaVendaPDF = async (venda: Venda, loja: Loja, emissor: Emissor, cliente?: { nome?: string; telefone?: string; documento?: string }) => {
  const jspdf = await getJsPDF();
  const doc = new jspdf.jsPDF();
  const M = 16;
  let y = 20;

  // Cabecalho do emissor
  doc.setFontSize(16); doc.setFont(undefined, 'bold');
  doc.text(emissor.razaoSocial || CONFIG.nome, M, y); y += 7;
  doc.setFont(undefined, 'normal'); doc.setFontSize(10);
  if (emissor.documento) { doc.text(emissor.tipoDoc + ': ' + emissor.documento, M, y); y += 5; }
  doc.text('Filial: ' + loja.nome, M, y); y += 5;
  doc.text(emissor.cidade + ', ' + new Date(venda.dataCompleta).toLocaleDateString('pt-BR'), M, y); y += 8;

  doc.setDrawColor(180); doc.line(M, y, 194, y); y += 8;

  // Titulo do documento
  doc.setFontSize(13); doc.setFont(undefined, 'bold');
  doc.text('RECIBO / NOTA DE VENDA', M, y);
  doc.setFontSize(10); doc.setFont(undefined, 'normal');
  doc.text('Nº ' + venda.id, 194, y, { align: 'right' }); y += 8;

  // Cliente
  if (cliente && (cliente.nome || cliente.telefone)) {
    doc.setFont(undefined, 'bold'); doc.text('Cliente:', M, y); doc.setFont(undefined, 'normal');
    doc.text(cliente.nome || '-', M + 22, y); y += 5;
    if (cliente.telefone) { doc.text('Telefone: ' + cliente.telefone, M, y); y += 5; }
    if (cliente.documento) { doc.text('Documento: ' + cliente.documento, M, y); y += 5; }
    y += 2;
  }

  // Itens
  doc.setFont(undefined, 'bold'); doc.setFontSize(10);
  doc.text('Descrição', M, y); doc.text('Qtd', 130, y); doc.text('Unit.', 150, y); doc.text('Total', 194, y, { align: 'right' });
  y += 3; doc.setDrawColor(220); doc.line(M, y, 194, y); y += 6;
  doc.setFont(undefined, 'normal');
  venda.itens.forEach(i => {
    const nome = i.nome.length > 52 ? i.nome.slice(0, 52) + '…' : i.nome;
    doc.text(nome, M, y);
    doc.text(String(i.qtd), 130, y);
    doc.text('R$ ' + i.preco.toFixed(2), 150, y);
    doc.text('R$ ' + (i.preco * i.qtd).toFixed(2), 194, y, { align: 'right' });
    y += 6;
    if (y > 265) { doc.addPage(); y = 20; }
  });

  y += 2; doc.setDrawColor(120); doc.line(M, y, 194, y); y += 8;
  doc.setFont(undefined, 'bold'); doc.setFontSize(13);
  doc.text('TOTAL', M, y);
  doc.text('R$ ' + venda.total.toFixed(2), 194, y, { align: 'right' }); y += 8;
  doc.setFont(undefined, 'normal'); doc.setFontSize(10);
  if (venda.desconto && venda.desconto > 0) { doc.text('Desconto aplicado: - R$ ' + venda.desconto.toFixed(2) + (venda.descontoPerc ? ' (' + venda.descontoPerc + '%)' : ''), M, y); y += 6; }
  if (venda.acrescimo && venda.acrescimo > 0) { doc.text('Acréscimo/taxa: + R$ ' + venda.acrescimo.toFixed(2), M, y); y += 6; }
  doc.text('Forma de pagamento: ' + venda.metodo, M, y); y += 6;

  if (emissor.dadosPagamento) {
    y += 2; doc.setFont(undefined, 'bold'); doc.text('Dados para pagamento:', M, y); y += 5;
    doc.setFont(undefined, 'normal');
    doc.text(doc.splitTextToSize(emissor.dadosPagamento, 178), M, y); y += 10;
  }

  y += 4; doc.setFontSize(9); doc.setTextColor(120);
  doc.text('Atendente: ' + venda.operador + '  •  Emitido em ' + new Date(venda.dataCompleta).toLocaleString('pt-BR'), M, y);
  y += 5; doc.text('Documento sem valor fiscal. Obrigado pela preferência!', M, y);

  doc.save('nota_' + venda.id + '.pdf');
};

// ==========================================
// 2.3 IA (HEURÍSTICA LOCAL) — sugestões de promoção por perfil + baixa saída
// ==========================================
interface SugestaoIA { titulo: string; detalhe: string; prioridade: 'alta' | 'media' | 'baixa'; }

const gerarSugestoesIA = (clienteId: string | null, clientes: Cliente[], vendas: Venda[], produtos: Produto[], loja: Loja): SugestaoIA[] => {
  const prodLoja = produtos.filter(p => p.loja_id === loja.id && p.type === 'produto');
  const vendasLoja = vendas.filter(v => v.loja_id === loja.id && v.status === 'CONCLUIDA');

  // Produtos de baixa saída: giro baixo E estoque presente
  const baixaSaida = prodLoja
    .filter(p => (p.mediaVendaDiaria || 0) <= 1 && p.estoque > 0)
    .sort((a, b) => (a.mediaVendaDiaria || 0) - (b.mediaVendaDiaria || 0))
    .slice(0, 5);

  const sugestoes: SugestaoIA[] = [];

  if (clienteId) {
    const cliente = clientes.find(c => c.id === clienteId);
    if (cliente) {
      const telDig = (cliente.telefone || '').replace(/\D/g, '');
      const comprasCliente = vendasLoja.filter(v =>
        (v.clienteTelefone && v.clienteTelefone.replace(/\D/g, '') === telDig) ||
        (v.clienteNome && cliente.nome && v.clienteNome.toLowerCase() === cliente.nome.toLowerCase())
      );
      const itensComprados = comprasCliente.flatMap(v => v.itens.map(i => i.nome));
      if (comprasCliente.length === 0) {
        sugestoes.push({ titulo: 'Cliente novo / sem histórico', detalhe: 'Ofereça uma revisão básica ou combo de boas-vindas para criar o primeiro registro de compra.', prioridade: 'media' });
      } else {
        const gasto = comprasCliente.reduce((a, v) => a + v.total, 0);
        sugestoes.push({ titulo: 'Perfil do cliente', detalhe: comprasCliente.length + ' compra(s), total R$ ' + gasto.toFixed(2) + '. Itens frequentes: ' + [...new Set(itensComprados)].slice(0, 4).join(', ') + '.', prioridade: 'baixa' });
      }
      // Cruza baixa saída com o que ainda NÃO comprou (cross-sell)
      const naoComprou = baixaSaida.filter(p => !itensComprados.includes(p.nome)).slice(0, 3);
      naoComprou.forEach(p => sugestoes.push({
        titulo: 'Promoção sugerida: ' + p.nome,
        detalhe: 'Produto de baixa saída (giro ' + (p.mediaVendaDiaria || 0) + '/dia, ' + p.estoque + ' em estoque). Ofereça com desconto ou combinado a um item que o cliente já leva.',
        prioridade: 'alta'
      }));
    }
  } else {
    // Visão geral da loja
    baixaSaida.slice(0, 4).forEach(p => sugestoes.push({
      titulo: 'Baixa saída: ' + p.nome,
      detalhe: 'Giro ' + (p.mediaVendaDiaria || 0) + '/dia, ' + p.estoque + ' em estoque. Sugestão: combo/kit com um item de alto giro, ou promoção relâmpago.',
      prioridade: 'alta'
    }));
    if (baixaSaida.length === 0) sugestoes.push({ titulo: 'Tudo girando bem', detalhe: 'Nenhum produto travado no momento. Foque em fidelizar clientes recorrentes.', prioridade: 'baixa' });
  }
  return sugestoes;
};

// ==========================================
// 2.4 RELATÓRIO POR PERÍODO (BI)
// ==========================================
interface RelatorioBI {
  vendas: Venda[];
  qtdVendas: number;
  faturamento: number;
  cmv: number;
  lucroBruto: number;
  ticketMedio: number;
  porMetodo: Record<MetodoPagamento, number>;
  topItens: { nome: string; qtd: number; total: number }[];
}

const calcularRelatorioPeriodo = (historicoVendas: Venda[], lojaId: string, de: string, ate: string): RelatorioBI => {
  const inicio = de ? new Date(de + 'T00:00:00').getTime() : -Infinity;
  const fim = ate ? new Date(ate + 'T23:59:59').getTime() : Infinity;
  const vendas = historicoVendas.filter(v => {
    if (v.loja_id !== lojaId || v.status !== 'CONCLUIDA') return false;
    const t = new Date(v.dataCompleta).getTime();
    return t >= inicio && t <= fim;
  });
  const faturamento = vendas.reduce((a, v) => a + v.total, 0);
  const cmv = vendas.reduce((a, v) => a + v.itens.reduce((s, i) => s + i.custo * i.qtd, 0), 0);
  const qtdVendas = vendas.length;
  const ticketMedio = qtdVendas > 0 ? faturamento / qtdVendas : 0;
  const porMetodo: Record<MetodoPagamento, number> = { DINHEIRO: 0, CARTAO: 0, PIX: 0, FIADO: 0 };
  vendas.forEach(v => { porMetodo[v.metodo] = (porMetodo[v.metodo] || 0) + v.total; });
  const mapaItens: Record<string, { nome: string; qtd: number; total: number }> = {};
  vendas.forEach(v => v.itens.forEach(i => {
    if (!mapaItens[i.nome]) mapaItens[i.nome] = { nome: i.nome, qtd: 0, total: 0 };
    mapaItens[i.nome].qtd += i.qtd;
    mapaItens[i.nome].total += i.preco * i.qtd;
  }));
  const topItens = Object.values(mapaItens).sort((a, b) => b.qtd - a.qtd).slice(0, 5);
  return { vendas, qtdVendas, faturamento, cmv, lucroBruto: faturamento - cmv, ticketMedio, porMetodo, topItens };
};

const exportarVendasExcel = async (rel: RelatorioBI, loja: Loja) => {
  const XLSX = await getXLSX();
  const ws = XLSX.utils.aoa_to_sheet([
    ['ID', 'Data', 'Vendedor', 'Cliente', 'Itens', 'Metodo', 'Total', 'Status'],
    ...rel.vendas.map(v => [v.id, new Date(v.dataCompleta).toLocaleString('pt-BR'), v.operador, v.clienteNome || '-', v.itens.map(i => i.qtd + 'x ' + i.nome).join(' | '), v.metodo, Number(v.total.toFixed(2)), v.status])
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Vendas');
  XLSX.writeFile(wb, 'vendas_' + loja.nome.replace(/\s+/g, '_') + '_' + carimbo() + '.xlsx');
};

const exportarBalancoExcel = async (rel: RelatorioBI, loja: Loja, despFixas: number, despFlut: number) => {
  const XLSX = await getXLSX();
  const lucroLiquido = rel.lucroBruto - despFixas - despFlut;
  const resumo = [
    ['BALANCO - ' + loja.nome],
    ['Faturamento', Number(rel.faturamento.toFixed(2))],
    ['CMV', Number(rel.cmv.toFixed(2))],
    ['Lucro Bruto', Number(rel.lucroBruto.toFixed(2))],
    ['Despesas Fixas', Number(despFixas.toFixed(2))],
    ['Despesas Flutuantes', Number(despFlut.toFixed(2))],
    ['Lucro Liquido', Number(lucroLiquido.toFixed(2))],
    ['Qtd Vendas', rel.qtdVendas],
    ['Ticket Medio', Number(rel.ticketMedio.toFixed(2))],
    [],
    ['Por metodo'],
    ['Dinheiro', Number(rel.porMetodo.DINHEIRO.toFixed(2))],
    ['Cartao', Number(rel.porMetodo.CARTAO.toFixed(2))],
    ['PIX', Number(rel.porMetodo.PIX.toFixed(2))]
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(resumo), 'Balanco');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Item', 'Qtd', 'Total'], ...rel.topItens.map(t => [t.nome, t.qtd, Number(t.total.toFixed(2))])]), 'Top Itens');
  XLSX.writeFile(wb, 'balanco_' + loja.nome.replace(/\s+/g, '_') + '_' + carimbo() + '.xlsx');
};

const exportarEstoqueExcel = async (produtos: Produto[], fornecedores: Fornecedor[], loja: Loja) => {
  const XLSX = await getXLSX();
  const linhas = produtos.filter(p => p.loja_id === loja.id).map(p => [
    p.sku, p.nome, p.type, Number(p.custo.toFixed(2)), Number(p.preco.toFixed(2)),
    p.type === 'produto' ? p.estoque : '∞',
    fornecedores.find(f => f.id === p.fornecedor_id)?.nome || '-'
  ]);
  const ws = XLSX.utils.aoa_to_sheet([['SKU', 'Nome', 'Tipo', 'Custo', 'Preco', 'Estoque', 'Fornecedor'], ...linhas]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Estoque');
  XLSX.writeFile(wb, 'estoque_' + loja.nome.replace(/\s+/g, '_') + '_' + carimbo() + '.xlsx');
};

const exportarOSExcel = async (ordens: OrdemServico[], loja: Loja) => {
  const XLSX = await getXLSX();
  const linhas = ordens.filter(o => o.loja_id === loja.id).map(o => [
    o.id, o.cliente, o.telefone, o.itemRecebido, o.descricaoProblema,
    Number(o.valorOrcado.toFixed(2)), o.status, o.previsaoEntrega, o.operador
  ]);
  const ws = XLSX.utils.aoa_to_sheet([['ID', 'Cliente', 'Telefone', 'Item', 'Problema', 'Valor', 'Status', 'Previsao', 'Operador'], ...linhas]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Ordens de Servico');
  XLSX.writeFile(wb, 'os_' + loja.nome.replace(/\s+/g, '_') + '_' + carimbo() + '.xlsx');
};

const exportarBalancoPDF = async (rel: RelatorioBI, loja: Loja, de: string, ate: string, despFixas: number, despFlut: number) => {
  const jspdf = await getJsPDF();
  const doc = new jspdf.jsPDF();
  const lucroLiquido = rel.lucroBruto - despFixas - despFlut;
  let y = 18;
  doc.setFontSize(16); doc.text(CONFIG.nome + ' - Balanco', 14, y); y += 8;
  doc.setFontSize(10);
  doc.text('Filial: ' + loja.nome, 14, y); y += 6;
  doc.text('Periodo: ' + (de || 'inicio') + ' ate ' + (ate || 'hoje'), 14, y); y += 6;
  doc.text('Gerado: ' + new Date().toLocaleString('pt-BR'), 14, y); y += 10;
  doc.setFontSize(12); doc.text('Resumo Financeiro', 14, y); y += 7; doc.setFontSize(10);
  [
    'Qtd. Vendas: ' + rel.qtdVendas,
    'Faturamento: R$ ' + rel.faturamento.toFixed(2),
    'CMV: R$ ' + rel.cmv.toFixed(2),
    'Lucro Bruto: R$ ' + rel.lucroBruto.toFixed(2),
    'Despesas Fixas: R$ ' + despFixas.toFixed(2),
    'Despesas Flutuantes: R$ ' + despFlut.toFixed(2),
    'Lucro Liquido: R$ ' + lucroLiquido.toFixed(2),
    'Ticket Medio: R$ ' + rel.ticketMedio.toFixed(2)
  ].forEach(l => { doc.text(l, 18, y); y += 6; });
  y += 4;
  doc.setFontSize(12); doc.text('Por Metodo', 14, y); y += 7; doc.setFontSize(10);
  (Object.keys(rel.porMetodo) as MetodoPagamento[]).forEach(m => { doc.text(m + ': R$ ' + rel.porMetodo[m].toFixed(2), 18, y); y += 6; });
  y += 4;
  doc.setFontSize(12); doc.text('Top 5 Itens', 14, y); y += 7; doc.setFontSize(10);
  if (rel.topItens.length === 0) { doc.text('Sem vendas no periodo.', 18, y); }
  else rel.topItens.forEach((i, idx) => { doc.text((idx + 1) + '. ' + i.nome + ' - ' + i.qtd + 'un - R$ ' + i.total.toFixed(2), 18, y); y += 6; });
  doc.save('balanco_' + loja.nome.replace(/\s+/g, '_') + '_' + carimbo() + '.pdf');
};

// ==========================================
// 3. DADOS INICIAIS (MOCK)
// ==========================================
const FUNCIONARIOS_INICIAIS: Funcionario[] = [
  { id: 'U1', codigo: '1011', nome: 'Carlos (Vendedor)', role: 'vendedor', ativo: true, criadoEm: new Date().toISOString() },
  { id: 'U2', codigo: '1022', nome: 'Mariana (Vendedor)', role: 'vendedor', ativo: true, criadoEm: new Date().toISOString() },
  { id: 'U3', codigo: '9999', nome: 'Alex Rocha (Moderador)', role: 'moderador', ativo: true, criadoEm: new Date().toISOString() },
  { id: 'U4', codigo: '2010', nome: 'Victor Rocha (Gerente)', role: 'admin', ativo: true, criadoEm: new Date().toISOString() }
];

const LOJAS_INICIAIS: Loja[] = [
  { id: 'L1', nome: 'Matriz' },
  { id: 'L2', nome: 'Praça Seca 1' },
  { id: 'L3', nome: 'Praça Seca 2' }
];

const FORNECEDORES_INICIAIS: Fornecedor[] = [
  { id: 'F1', nome: 'Cervejaria Nacional (Pilsen)', contato: 'pedidos@cervnacional.com.br', prazoDias: 3, criadoEm: new Date().toISOString() },
  { id: 'F2', nome: 'Importadora Internacional (IPA / especiais)', contato: 'import@chopimport.com.br', prazoDias: 7, criadoEm: new Date().toISOString() },
  { id: 'F3', nome: 'Distribuidora CO2 / Acessórios', contato: 'vendas@co2acessorios.com.br', prazoDias: 2, criadoEm: new Date().toISOString() },
  { id: 'F4', nome: 'Chopeiras & Equipamentos RJ', contato: 'equip@chopeirasrj.com.br', prazoDias: 5, criadoEm: new Date().toISOString() }
];

const PRODUTOS_INICIAIS: Produto[] = [
  { id: 'P1', loja_id: 'L1', fornecedor_id: 'F1', type: 'produto', sku: 'BAR-P30', nome: 'Barril Chopp Pilsen 30L', categoria: 'barril', custo: 210, preco: 320, estoque: 10, mediaVendaDiaria: 1, criadoEm: new Date().toISOString() },
  { id: 'P2', loja_id: 'L1', fornecedor_id: 'F1', type: 'produto', sku: 'BAR-P50', nome: 'Barril Chopp Pilsen 50L', categoria: 'barril', custo: 320, preco: 480, estoque: 8, mediaVendaDiaria: 1, criadoEm: new Date().toISOString() },
  { id: 'P3', loja_id: 'L1', fornecedor_id: 'F2', type: 'produto', sku: 'BAR-I30', nome: 'Barril Chopp IPA 30L', categoria: 'barril', custo: 250, preco: 380, estoque: 6, mediaVendaDiaria: 0.5, criadoEm: new Date().toISOString() },
  { id: 'P4', loja_id: 'L1', fornecedor_id: 'F1', type: 'produto', sku: 'BAR-M50', nome: 'Barril Chopp Puro Malte 50L', categoria: 'barril', custo: 300, preco: 460, estoque: 6, mediaVendaDiaria: 0.5, criadoEm: new Date().toISOString() },
  { id: 'P5', loja_id: 'L1', fornecedor_id: 'F3', type: 'produto', sku: 'CO2-REC', nome: 'Cilindro CO2 (recarga)', categoria: 'acessorio', custo: 45, preco: 90, estoque: 20, mediaVendaDiaria: 1, criadoEm: new Date().toISOString() },
  { id: 'P6', loja_id: 'L1', fornecedor_id: 'F3', type: 'produto', sku: 'GAS-CIL', nome: 'Cilindro CO2 novo 4kg', categoria: 'acessorio', custo: 380, preco: 590, estoque: 8, mediaVendaDiaria: 0.2, criadoEm: new Date().toISOString() },
  { id: 'P7', loja_id: 'L1', fornecedor_id: 'F4', type: 'produto', sku: 'COP-300', nome: 'Copo chopp 300ml (cx 50un)', categoria: 'acessorio', custo: 60, preco: 110, estoque: 30, mediaVendaDiaria: 2, criadoEm: new Date().toISOString() },
  { id: 'P8', loja_id: 'L1', fornecedor_id: 'F4', type: 'produto', sku: 'CHO-VND', nome: 'Chopeira elétrica 2 vias (venda)', categoria: 'equipamento', custo: 2400, preco: 3600, estoque: 3, mediaVendaDiaria: 0.1, criadoEm: new Date().toISOString() }
];

const SERVICOS_INICIAIS: Servico[] = [
  { id: 'S1', nome: 'Aluguel Chopeira Simples (diária)', preco: 120 },
  { id: 'S2', nome: 'Aluguel Chopeira Completa — chopeira + CO2 + torneira (diária)', preco: 200 },
  { id: 'S3', nome: 'Entrega e instalação no evento', preco: 80 },
  { id: 'S4', nome: 'Retirada / recolhimento', preco: 50 },
  { id: 'S5', nome: 'Higienização de chopeira', preco: 60 },
  { id: 'S6', nome: 'Extração / troca de barril no evento', preco: 40 }
];

const CLIENTES_INICIAIS: Cliente[] = [];

// ==========================================
// 4. ESTILOS COMPARTILHADOS
// ==========================================
const sharedStyles = {
  overlay: {
    position: 'fixed' as const,
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.85)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    padding: '20px'
  },
  btnPagar: {
    flex: 1,
    padding: '12px',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: 'bold' as const,
    cursor: 'pointer',
    marginBottom: '4px'
  },
  inputForm: {
    padding: '8px 10px',
    border: '1px solid #ddd',
    borderRadius: '6px',
    fontSize: '13px',
    minWidth: '100px',
    flex: 1
  },
  td: {
    padding: '10px 8px',
    fontSize: '13px',
    borderBottom: '1px solid #eee'
  }
};

const MiniThumb = ({ src }: { src?: string }) =>
  src
    ? <img src={src} alt="" style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 6, marginRight: 8, flexShrink: 0 }} />
    : <span style={{ width: 36, height: 36, borderRadius: 6, marginRight: 8, background: '#f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>{CONFIG.emoji}</span>;

// ==========================================
// 5. COMPONENTES MODAIS
// ==========================================
const ModalPix = ({ venda, onConfirmar, onCancelar }: { venda: Venda; onConfirmar: () => void; onCancelar: () => void; }) => {
  const [processando, setProcessando] = useState(false);
  const lidarConfirmacao = () => { setProcessando(true); setTimeout(() => { onConfirmar(); setProcessando(false); }, 1500); };
  return (
    <div style={sharedStyles.overlay}>
      <div style={{ backgroundColor: '#fff', borderRadius: '12px', padding: '24px', width: '100%', maxWidth: '400px', textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '8px' }}>⚡</div>
        <h3 style={{ margin: 0, color: '#2e7d32' }}>Pagamento via PIX</h3>
        <div style={{ backgroundColor: '#e8f5e9', padding: '16px', borderRadius: '8px', margin: '20px 0' }}>
          <small style={{ color: '#888' }}>VALOR TOTAL</small>
          <h2 style={{ margin: '4px 0 0', fontSize: '32px', color: '#2e7d32' }}>R$ {venda.total.toFixed(2)}</h2>
        </div>
        <img src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(`PIX|BIKESHOP|${venda.id}|R$${venda.total.toFixed(2)}`)}`} alt="QR Code" style={{ border: '3px solid #2e7d32', borderRadius: '12px', padding: '12px', marginBottom: '20px' }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button style={{ padding: '14px', backgroundColor: '#2e7d32', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }} onClick={lidarConfirmacao} disabled={processando}>{processando ? '⏳ Processando...' : '✅ Confirmar Recebimento'}</button>
          <button style={{ padding: '14px', backgroundColor: 'transparent', color: '#999', border: '1px solid #ddd', borderRadius: '8px', cursor: 'pointer' }} onClick={onCancelar} disabled={processando}>Cancelar</button>
        </div>
      </div>
    </div>
  );
};

const ModalOrcamento = ({ orcamento, onFechar }: { orcamento: Orcamento; onFechar: () => void; }) => {
  const textoCompleto = `ORÇAMENTO - ${orcamento.loja}\nData: ${orcamento.data}\nOperador: ${orcamento.operador}\n\n${orcamento.itens.map(i => `${i.qtd}x ${i.nome} - R$ ${(i.preco * i.qtd).toFixed(2)}`).join('\n')}\n\nTOTAL: R$ ${orcamento.total.toFixed(2)}\nValidade: ${orcamento.validade}`;
  const imprimir = () => {
    const janela = window.open('', '_blank', 'width=380,height=700');
    if (!janela) return alert('⚠️ Permita pop-ups no navegador para imprimir!');
    janela.document.write(`<html><head><title>Orçamento ${orcamento.id}</title><style>body{font-family:monospace;padding:20px;width:280px}table{width:100%;border-collapse:collapse;margin:12px 0}td{padding:4px 0;font-size:12px;border-bottom:1px dotted #ddd}.total{font-weight:bold;font-size:15px;border-top:2px solid #000;padding-top:8px;margin-top:8px}.rodape{text-align:center;font-size:10px;margin-top:16px;color:#555;border-top:1px dashed #999;padding-top:8px}</style></head><body><h2 style="text-align:center">🚲 ${orcamento.loja}</h2><p style="text-align:center;font-size:11px">ORÇAMENTO Nº ${orcamento.id}<br/>${orcamento.data}</p><table>${orcamento.itens.map(i => `<tr><td>${i.qtd}x ${i.nome}</td><td style="text-align:right">R$ ${(i.preco * i.qtd).toFixed(2)}</td></tr>`).join('')}</table><div class="total">TOTAL: R$ ${orcamento.total.toFixed(2)}</div><div class="rodape">Atendente: ${orcamento.operador}<br/>Obrigado pela preferência!</div></body></html>`);
    janela.document.close(); janela.focus(); setTimeout(() => janela.print(), 500);
  };
  return (
    <div style={sharedStyles.overlay} onClick={onFechar}>
      <div style={{ backgroundColor: '#fff', borderRadius: '12px', padding: '24px', width: '100%', maxWidth: '380px', position: 'relative' }} onClick={e => e.stopPropagation()}>
        <button style={{ position: 'absolute', top: '12px', right: '12px', background: '#f5f5f5', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer' }} onClick={onFechar}>✕</button>
        <h3 style={{ margin: 0, color: '#e65100', textAlign: 'center' }}>📋 Orçamento {orcamento.id}</h3>
        <div style={{ border: '1px solid #eee', borderRadius: '8px', padding: '8px 12px', maxHeight: '160px', overflowY: 'auto', margin: '16px 0' }}>
          {orcamento.itens.map(i => (
            <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '13px', borderBottom: '1px dashed #eee' }}><span>{i.qtd}x {i.nome}</span><strong>R$ {(i.preco * i.qtd).toFixed(2)}</strong></div>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', fontWeight: 'bold', borderTop: '2px solid #111', paddingTop: '12px', marginBottom: '16px' }}><span>TOTAL</span><strong>R$ {orcamento.total.toFixed(2)}</strong></div>
        <div style={{ textAlign: 'center', marginBottom: '16px' }}><img src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(textoCompleto)}`} alt="QR" style={{ border: '3px solid #e65100', borderRadius: '8px', padding: '8px' }} /></div>
        <button style={{ width: '100%', padding: '12px', backgroundColor: '#111', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }} onClick={imprimir}>🖨️ Imprimir</button>
      </div>
    </div>
  );
};

const ModalOS = ({ venda, onFechar }: { venda: Venda; onFechar: () => void }) => {
  const textoOS = `\n  ========================================\n  ORDEM DE SERVIÇO / OS\n  ========================================\n  Loja: ${venda.loja_id}  (ID: ${venda.id})\n  Data: ${new Date(venda.dataCompleta).toLocaleString('pt-BR')}\n  Operador: ${venda.operador}\n  ----------------------------------------\n  ITENS:\n  ${venda.itens.map(i => `  ${i.qtd}x ${i.nome}  -  R$ ${(i.preco * i.qtd).toFixed(2)}`).join('\n')}\n  ----------------------------------------\n  TOTAL: R$ ${venda.total.toFixed(2)}\n  Método: ${venda.metodo}\n  ========================================\n  Assinatura do Cliente: __________________\n  `;
  const imprimir = () => {
    const janela = window.open('', '_blank', 'width=380,height=700');
    if (!janela) return alert('⚠️ Permita pop-ups!');
    janela.document.write(`<html><head><title>OS ${venda.id}</title><style>body{font-family:monospace;padding:20px}pre{white-space:pre-wrap;font-size:14px}</style></head><body><pre>${textoOS}</pre></body></html>`);
    janela.document.close(); janela.focus(); setTimeout(() => janela.print(), 500);
  };
  return (
    <div style={sharedStyles.overlay} onClick={onFechar}>
      <div style={{ backgroundColor: '#fff', borderRadius: '12px', padding: '24px', maxWidth: '500px', width: '100%', position: 'relative' }} onClick={e => e.stopPropagation()}>
        <button style={{ position: 'absolute', top: '8px', right: '8px', background: '#f5f5f5', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer' }} onClick={onFechar}>✕</button>
        <h3 style={{ marginTop: 0, textAlign: 'center' }}>📄 Ordem de Serviço</h3>
        <pre style={{ backgroundColor: '#f9f9f9', padding: '12px', borderRadius: '6px', maxHeight: '300px', overflow: 'auto', fontSize: '13px', whiteSpace: 'pre-wrap' }}>{textoOS}</pre>
        <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
          <button onClick={imprimir} style={{ flex: 1, padding: '10px', backgroundColor: '#e65100', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>🖨️ Imprimir</button>
          <button onClick={() => baixarArquivo(textoOS, `OS_${venda.id}.txt`, 'text/plain')} style={{ flex: 1, padding: '10px', backgroundColor: '#2e7d32', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>⬇️ Baixar .txt</button>
        </div>
      </div>
    </div>
  );
};

const ModalEnviarOS = ({ os, loja, onFechar }: { os: OrdemServico; loja: Loja; onFechar: () => void }) => {
  const statusLabel: Record<StatusOS, string> = { ABERTA: 'Aberta', EM_ANDAMENTO: 'Em andamento', PRONTA: 'Pronta', ENTREGUE: 'Entregue', CANCELADA: 'Cancelada' };
  const resumo = `ORDEM DE SERVIÇO - ${loja.nome}\nNº: ${os.id}\nCliente: ${os.cliente}\nItem: ${os.itemRecebido}\nProblema: ${os.descricaoProblema || '-'}\nValor orçado: R$ ${os.valorOrcado.toFixed(2)}\nStatus: ${statusLabel[os.status]}\nPrevisão: ${os.previsaoEntrega || 'a definir'}\nAtendente: ${os.operador}`;
  const telLimpo = (os.telefone || '').replace(/\D/g, '');
  const telZap = telLimpo ? (telLimpo.startsWith('55') ? telLimpo : '55' + telLimpo) : '';
  const linkZap = telZap ? 'https://wa.me/' + telZap + '?text=' + encodeURIComponent(resumo) : 'https://wa.me/?text=' + encodeURIComponent(resumo);
  const qrSrc = 'https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=' + encodeURIComponent(resumo);
  const copiar = async () => { try { await navigator.clipboard.writeText(resumo); alert('✅ Resumo copiado!'); } catch { alert('Selecione o texto manualmente.'); } };
  return (
    <div style={sharedStyles.overlay} onClick={onFechar}>
      <div style={{ backgroundColor: '#fff', borderRadius: '12px', padding: '24px', maxWidth: '420px', width: '100%', position: 'relative', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
        <button style={{ position: 'absolute', top: '8px', right: '8px', background: '#f5f5f5', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer' }} onClick={onFechar}>✕</button>
        <h3 style={{ marginTop: 0, color: '#e65100' }}>📤 Enviar OS ao cliente</h3>
        <p style={{ fontSize: '12px', color: '#666', margin: '0 0 12px' }}>{os.cliente} • {os.telefone || 'sem telefone'}</p>
        <div style={{ marginBottom: '12px' }}><img src={qrSrc} alt="QR da OS" style={{ border: '3px solid #e65100', borderRadius: '10px', padding: '8px' }} /><div style={{ fontSize: '11px', color: '#888', marginTop: '6px' }}>Cliente escaneia e vê os dados da OS</div></div>
        <pre style={{ textAlign: 'left', backgroundColor: '#f9f9f9', padding: '12px', borderRadius: '6px', fontSize: '12px', whiteSpace: 'pre-wrap', maxHeight: '150px', overflow: 'auto' }}>{resumo}</pre>
        <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
          <a href={linkZap} target="_blank" rel="noopener noreferrer" style={{ flex: 1, padding: '12px', backgroundColor: '#25D366', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', textDecoration: 'none', display: 'inline-block' }}>💬 WhatsApp</a>
          <button onClick={copiar} style={{ flex: 1, padding: '12px', backgroundColor: '#455a64', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>📋 Copiar</button>
        </div>
      </div>
    </div>
  );
};

const ModalIA = ({ resultados, onFechar }: { resultados: ResultadoIA[]; onFechar: () => void }) => (
  <div style={sharedStyles.overlay} onClick={onFechar}>
    <div style={{ backgroundColor: '#fff', borderRadius: '12px', padding: '24px', maxWidth: '600px', width: '100%', maxHeight: '80vh', overflowY: 'auto', position: 'relative' }} onClick={e => e.stopPropagation()}>
      <button style={{ position: 'absolute', top: '8px', right: '8px', background: '#f5f5f5', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', fontSize: '16px' }} onClick={onFechar}>✕</button>
      <h3 style={{ marginTop: 0, color: '#e65100' }}>🧠 IA: Previsão de Esgotamento</h3>
      {resultados.length === 0 ? <p style={{ color: '#666' }}>Nenhum produto físico.</p> : resultados.map(a => (
        <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', backgroundColor: '#fff8e1', padding: '10px', marginBottom: '6px', borderRadius: '6px', borderLeft: a.statusCompra.includes('CRÍTICO') ? '4px solid red' : a.statusCompra.includes('ALERTA') ? '4px solid orange' : '4px solid green' }}>
          <div><strong>{a.nome}</strong><small style={{ color: '#666', marginLeft: '8px' }}>• {a.nomeForn} ({a.prazoForn}d)</small></div>
          <div style={{ textAlign: 'right' }}><strong style={{ color: a.statusCompra.includes('CRÍTICO') ? 'red' : a.statusCompra.includes('ALERTA') ? 'orange' : 'green' }}>{a.statusCompra.includes('CRÍTICO') ? '🚨' : a.statusCompra.includes('ALERTA') ? '⚠️' : '✅'} ~{a.diasRestantes}d</strong><br /><small style={{ color: '#666' }}>Giro: {a.mediaVendaDiaria}/dia</small></div>
        </div>
      ))}
      <button onClick={onFechar} style={{ marginTop: '16px', width: '100%', padding: '10px', backgroundColor: '#e65100', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>Fechar</button>
    </div>
  </div>
);

// Modal: NOTA DA VENDA (PDF formal) — aparece ao finalizar. Dados do emissor editáveis + cliente.
const ModalNotaVenda = ({ venda, loja, emissor, clientes, onSalvarEmissor, onCadastrarCliente, onAnexarCliente, onFechar }: {
  venda: Venda; loja: Loja; emissor: Emissor; clientes: Cliente[];
  onSalvarEmissor: (e: Emissor) => void;
  onCadastrarCliente: (c: Cliente) => void;
  onAnexarCliente: (vendaId: string, nome: string, telefone: string) => void;
  onFechar: () => void;
}) => {
  const [clienteSel, setClienteSel] = useState('');
  const [novoNome, setNovoNome] = useState(venda.clienteNome || '');
  const [novoTel, setNovoTel] = useState(venda.clienteTelefone || '');
  const [novoDoc, setNovoDoc] = useState('');
  const [editEmissor, setEditEmissor] = useState(false);
  const [em, setEm] = useState<Emissor>(emissor);

  const clienteEscolhido = clientes.find(c => c.id === clienteSel);
  const nomeFinal = clienteEscolhido ? clienteEscolhido.nome : novoNome.trim();
  const telFinal = clienteEscolhido ? clienteEscolhido.telefone : novoTel;
  const docFinal = clienteEscolhido ? (clienteEscolhido.documento || '') : novoDoc;

  const anexar = () => {
    if (!nomeFinal && !telFinal) return;
    const telOk = telFinal ? (validarTelefone(telFinal) || '') : '';
    if (telFinal && !telOk) { alert('Telefone deve ter de 8 a 14 dígitos.'); return; }
    onAnexarCliente(venda.id, nomeFinal, telOk);
    if (!clienteEscolhido && nomeFinal) {
      onCadastrarCliente({ id: 'CLI_' + Date.now(), loja_id: loja.id, nome: sanitizar(nomeFinal), telefone: telOk, documento: sanitizar(docFinal), observacao: '', criadoEm: new Date().toISOString() });
    }
    alert('✅ Cliente vinculado à venda.');
  };

  const gerarPDF = () => {
    if (editEmissor) onSalvarEmissor(em);
    gerarNotaVendaPDF({ ...venda, clienteNome: nomeFinal || venda.clienteNome, clienteTelefone: (validarTelefone(telFinal || '') || '') }, loja, editEmissor ? em : emissor, { nome: nomeFinal, telefone: validarTelefone(telFinal || '') || '', documento: docFinal });
  };

  const whats = () => {
    const e = editEmissor ? em : emissor;
    const texto = `*${e.razaoSocial}*\n${e.documento ? e.tipoDoc + ': ' + e.documento + '\n' : ''}${e.cidade}, ${new Date(venda.dataCompleta).toLocaleDateString('pt-BR')}\n\n*RECIBO / NOTA* Nº ${venda.id}\n${nomeFinal ? 'Cliente: ' + nomeFinal + '\n' : ''}--------------------------------\n${venda.itens.map(i => i.qtd + 'x ' + i.nome + ' - R$ ' + (i.preco * i.qtd).toFixed(2)).join('\n')}\n--------------------------------\n*TOTAL: R$ ${venda.total.toFixed(2)}*\nPagamento: ${venda.metodo}\n${e.dadosPagamento ? '\n' + e.dadosPagamento : ''}\n\nObrigado pela preferência!`;
    const telDig = validarTelefone(telFinal || '');
    const alvo = telDig ? (telDig.startsWith('55') ? telDig : '55' + telDig) : '';
    window.open((alvo ? 'https://wa.me/' + alvo + '?text=' : 'https://wa.me/?text=') + encodeURIComponent(texto), '_blank');
  };

  const inp: any = { ...sharedStyles.inputForm, width: '100%', marginBottom: '6px' };

  return (
    <div style={sharedStyles.overlay} onClick={onFechar}>
      <div style={{ backgroundColor: '#fff', borderRadius: '12px', padding: '22px', maxWidth: '440px', width: '100%', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <button style={{ position: 'absolute', top: '8px', right: '8px', background: '#f5f5f5', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer' }} onClick={onFechar}>✕</button>
        <div style={{ textAlign: 'center' }}><div style={{ fontSize: '38px' }}>✅</div><h3 style={{ margin: '0 0 2px', color: '#2e7d32' }}>Venda concluída!</h3><p style={{ fontSize: '12px', color: '#666', margin: '0 0 12px' }}>Total R$ {venda.total.toFixed(2)} • {venda.metodo}</p></div>

        <div style={{ backgroundColor: '#f9f8f3', borderRadius: '8px', padding: '12px', marginBottom: '12px' }}>
          <strong style={{ fontSize: '13px' }}>👤 Cliente (opcional)</strong>
          <select value={clienteSel} onChange={e => setClienteSel(e.target.value)} style={{ ...inp, marginTop: '6px' }}>
            <option value="">-- Novo / sem cadastro --</option>
            {clientes.filter(c => c.loja_id === loja.id).map(c => <option key={c.id} value={c.id}>{c.nome} ({c.telefone})</option>)}
          </select>
          {!clienteEscolhido && (
            <>
              <input type="text" placeholder="Nome do cliente" value={novoNome} onChange={e => setNovoNome(e.target.value)} style={inp} />
              <input type="text" placeholder="WhatsApp (8 a 14 dígitos)" value={novoTel} onChange={e => setNovoTel(e.target.value)} style={inp} />
              <input type="text" placeholder="CPF/CNPJ (opcional)" value={novoDoc} onChange={e => setNovoDoc(e.target.value)} style={inp} />
            </>
          )}
          <button onClick={anexar} style={{ ...sharedStyles.btnPagar, backgroundColor: '#455a64', padding: '8px' }}>🔗 Vincular / cadastrar cliente</button>
        </div>

        <button onClick={() => setEditEmissor(!editEmissor)} style={{ background: 'none', border: 'none', color: '#e65100', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', marginBottom: '6px' }}>{editEmissor ? '▲ Ocultar dados da nota' : '▼ Editar dados da nota (emissor)'}</button>
        {editEmissor && (
          <div style={{ backgroundColor: '#fff8f2', borderRadius: '8px', padding: '12px', marginBottom: '12px' }}>
            <input type="text" placeholder="Razão social / Nome do emissor" value={em.razaoSocial} onChange={e => setEm({ ...em, razaoSocial: e.target.value })} style={inp} />
            <div style={{ display: 'flex', gap: '6px' }}>
              <select value={em.tipoDoc} onChange={e => setEm({ ...em, tipoDoc: e.target.value as 'CNPJ' | 'CPF' })} style={{ ...inp, maxWidth: '90px' }}><option value="CNPJ">CNPJ</option><option value="CPF">CPF</option></select>
              <input type="text" placeholder="Número do documento" value={em.documento} onChange={e => setEm({ ...em, documento: e.target.value })} style={inp} />
            </div>
            <input type="text" placeholder="Cidade" value={em.cidade} onChange={e => setEm({ ...em, cidade: e.target.value })} style={inp} />
            <textarea placeholder="Dados de pagamento (chave PIX, conta...)" value={em.dadosPagamento} onChange={e => setEm({ ...em, dadosPagamento: e.target.value })} style={{ ...inp, minHeight: '50px' }} />
            <small style={{ color: '#888' }}>A data usa o dia da venda automaticamente. Salvo ao gerar a nota.</small>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button onClick={gerarPDF} style={{ padding: '13px', backgroundColor: '#c62828', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>📄 Gerar Nota (PDF formal)</button>
          <button onClick={whats} style={{ padding: '13px', backgroundColor: '#25D366', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>💬 Enviar por WhatsApp</button>
          <button onClick={onFechar} style={{ padding: '11px', backgroundColor: '#f5f5f5', color: '#333', border: '1px solid #ddd', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>Fechar</button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 6. TELAS DO SISTEMA
// ==========================================
const Login = ({ onLogin }: { onLogin: (codigo: string) => boolean; }) => {
  const [matricula, setMatricula] = useState('');
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#eae9e4' }}>
      <div style={{ backgroundColor: '#fff', padding: '32px', borderRadius: '12px', width: '360px', textAlign: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}>
        <h1 style={{ fontSize: '24px', margin: '0 0 5px', color: CONFIG.corPrimaria }}>{CONFIG.emoji} {CONFIG.nome}</h1>
        <p style={{ fontSize: '12px', color: '#666', marginBottom: '20px' }}>{CONFIG.subtitulo}</p>
        <form onSubmit={e => { e.preventDefault(); onLogin(matricula.trim()); setMatricula(''); }}>
          <input type="password" placeholder="Sua Matrícula" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #ccc', marginBottom: '15px', boxSizing: 'border-box' }} value={matricula} onChange={e => setMatricula(e.target.value)} autoFocus />
          <button type="submit" style={{ width: '100%', padding: '12px', backgroundColor: '#111', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>🔓 Autenticar</button>
        </form>
        <p style={{ fontSize: '11px', color: '#888', marginTop: '15px' }}>💡 <code>9999</code> = Moderador | <code>2010</code> = Admin | <code>1011</code> = Vendedor</p>
      </div>
    </div>
  );
};

const SeletorLoja = ({ usuario, lojas, onSelecionar, onLogout }: { usuario: Funcionario; lojas: Loja[]; onSelecionar: (l: Loja) => void; onLogout: () => void; }) => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#eae9e4' }}>
    <div style={{ backgroundColor: '#fff', padding: '32px', borderRadius: '12px', width: '360px', textAlign: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}>
      <h2 style={{ margin: '0 0 5px' }}>Olá, {usuario.nome.split(' ')[0]}!</h2>
      <span style={{ backgroundColor: '#e65100', color: '#fff', padding: '3px 10px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold' }}>{usuario.role.toUpperCase()}</span>
      <p style={{ fontSize: '11px', color: '#666', margin: '20px 0 10px' }}>SELECIONE O TERMINAL</p>
      {lojas.map(l => <button key={l.id} onClick={() => onSelecionar(l)} style={{ display: 'block', width: '100%', padding: '16px', marginBottom: '10px', backgroundColor: '#f9f9f9', border: '2px solid #eee', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold' }}>🚲 {l.nome}</button>)}
      <button onClick={onLogout} style={{ width: '100%', padding: '12px', backgroundColor: 'transparent', color: '#c94b4b', border: '1px solid #c94b4b', borderRadius: '8px', cursor: 'pointer', marginTop: '10px' }}>🚪 Desconectar</button>
    </div>
  </div>
);

// ==========================================
// MODAL: DEVOLUÇÃO / TROCA (retorna itens ao estoque)
// ==========================================
const ModalDevolucao = ({ venda, onConfirmar, onFechar }: { venda: Venda; onConfirmar: (itens: { id: string; nome: string; qtd: number }[], troca: boolean, motivo: string) => void; onFechar: () => void }) => {
  const [qtds, setQtds] = useState<Record<string, number>>(() => Object.fromEntries(venda.itens.map(i => [i.id, 0])));
  const [troca, setTroca] = useState(false);
  const [motivo, setMotivo] = useState('');
  const valor = venda.itens.reduce((a, i) => a + i.preco * (qtds[i.id] || 0), 0);
  const confirmar = () => {
    const itens = venda.itens.filter(i => (qtds[i.id] || 0) > 0).map(i => ({ id: i.id, nome: i.nome, qtd: qtds[i.id] }));
    if (itens.length === 0) { alert('Selecione a quantidade a devolver.'); return; }
    onConfirmar(itens, troca, sanitizar(motivo));
  };
  return (
    <div style={sharedStyles.overlay} onClick={onFechar}>
      <div style={{ backgroundColor: '#fff', borderRadius: '12px', padding: '22px', maxWidth: '440px', width: '100%', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <button style={{ position: 'absolute', top: '8px', right: '8px', background: '#f5f5f5', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer' }} onClick={onFechar}>✕</button>
        <h3 style={{ marginTop: 0, color: '#e65100' }}>↩️ Devolução / Troca</h3>
        <p style={{ fontSize: '12px', color: '#666', margin: '0 0 10px' }}>Venda {venda.id} • escolha o que volta ao estoque.</p>
        <div style={{ maxHeight: '220px', overflowY: 'auto', marginBottom: '10px' }}>
          {venda.itens.map(i => (
            <div key={i.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px dashed #eee' }}>
              <div style={{ flex: 1 }}><strong style={{ fontSize: '13px' }}>{i.nome}</strong><br /><small style={{ color: '#888' }}>vendido: {i.qtd} • R$ {i.preco.toFixed(2)}</small></div>
              <input type="number" min="0" max={i.qtd} value={qtds[i.id]} onChange={e => setQtds({ ...qtds, [i.id]: Math.max(0, Math.min(i.qtd, Number(e.target.value) || 0)) })} style={{ width: '64px', padding: '6px', border: '1px solid #ddd', borderRadius: '6px' }} />
            </div>
          ))}
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', marginBottom: '8px' }}>
          <input type="checkbox" checked={troca} onChange={e => setTroca(e.target.checked)} /> É uma <strong>troca</strong> (cliente leva outro item no caixa)
        </label>
        <textarea placeholder="Motivo (defeito, tamanho, arrependimento...)" value={motivo} onChange={e => setMotivo(e.target.value)} style={{ ...sharedStyles.inputForm, width: '100%', minHeight: '50px', marginBottom: '10px' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}><span style={{ fontSize: '13px', color: '#666' }}>Valor devolvido:</span><strong style={{ color: '#c62828', fontSize: '18px' }}>R$ {valor.toFixed(2)}</strong></div>
        <button onClick={confirmar} style={{ width: '100%', padding: '12px', backgroundColor: '#e65100', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>{troca ? '🔁 Registrar Troca' : '↩️ Registrar Devolução'}</button>
      </div>
    </div>
  );
};

// ==========================================
// ABA VENDAS
// ==========================================
const AbaVendas = ({ loja, historicoVendas, onEstornar, onDevolver }: { loja: Loja; historicoVendas: Venda[]; onEstornar: (id: string) => void; onDevolver?: (vendaId: string, itens: { id: string; nome: string; qtd: number }[], troca: boolean, motivo: string) => void }) => {
  const [devVenda, setDevVenda] = useState<Venda | null>(null);
  const vendas = historicoVendas.filter((v: Venda) => v.loja_id === loja.id && v.status !== 'ESTORNADA');
  const totalFaturado = vendas.filter(v => v.status === 'CONCLUIDA').reduce((a, v) => a + v.total, 0);
  const qtdVendas = vendas.filter(v => v.status === 'CONCLUIDA').length;
  const ticketMedio = qtdVendas > 0 ? totalFaturado / qtdVendas : 0;
  const [exportando, setExportando] = useState(false);

  const exportarRegistroExcel = async () => {
    if (vendas.length === 0) { alert('Nenhuma venda pra exportar.'); return; }
    setExportando(true);
    try {
      const XLSX = await getXLSX();
      const ws = XLSX.utils.aoa_to_sheet([['ID', 'Data/Hora', 'Vendedor', 'Cliente', 'Itens', 'Metodo', 'Total', 'Status'], ...vendas.map((v: Venda) => [v.id, new Date(v.dataCompleta).toLocaleString('pt-BR'), v.operador, v.clienteNome || '-', v.itens.map((i: ItemVenda) => i.qtd + 'x ' + i.nome).join(' | '), v.metodo, Number(v.total.toFixed(2)), v.status])]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Registro de Vendas');
      XLSX.writeFile(wb, 'registro_vendas_' + loja.nome.replace(/\s+/g, '_') + '.xlsx');
    } catch (e) { alert('Erro ao gerar Excel: ' + (e as Error).message); }
    finally { setExportando(false); }
  };

  const exportarRegistroJSON = () => {
    if (vendas.length === 0) { alert('Nenhuma venda pra exportar.'); return; }
    baixarArquivo(JSON.stringify({ exportadoEm: new Date().toISOString(), loja: loja.nome, totalRegistros: vendas.length, vendas }, null, 2), 'registro_vendas_' + loja.nome.replace(/\s+/g, '_') + '.json', 'application/json');
  };

  return (
    <div style={{ padding: '20px', flex: 1, overflowY: 'auto' }}>
      <h2 style={{ margin: '0 0 4px' }}>🧾 Vendas da Loja</h2>
      <p style={{ color: '#666', fontSize: '13px', marginBottom: '12px' }}>{loja.nome} • {vendas.length} operações registradas</p>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <button onClick={exportarRegistroExcel} disabled={exportando} style={{ padding: '10px 14px', backgroundColor: '#217346', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold', opacity: exportando ? 0.6 : 1 }}>{exportando ? '⏳ Gerando...' : '📗 Exportar Excel (vendas + vendedor)'}</button>
        <button onClick={exportarRegistroJSON} style={{ padding: '10px 14px', backgroundColor: '#455a64', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }}>🗄️ Exportar JSON</button>
      </div>
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
        <div style={{ backgroundColor: '#fff', padding: '14px 18px', borderRadius: '8px', borderLeft: '5px solid #e65100', flex: 1, minWidth: '140px' }}><small style={{ color: '#666' }}>💰 Total Faturado</small><h3 style={{ color: '#e65100', margin: '4px 0 0' }}>R$ {totalFaturado.toFixed(2)}</h3></div>
        <div style={{ backgroundColor: '#fff', padding: '14px 18px', borderRadius: '8px', borderLeft: '5px solid #2e7d32', flex: 1, minWidth: '140px' }}><small style={{ color: '#666' }}>🧾 Qtd. Vendas</small><h3 style={{ color: '#2e7d32', margin: '4px 0 0' }}>{qtdVendas}</h3></div>
        <div style={{ backgroundColor: '#fff', padding: '14px 18px', borderRadius: '8px', borderLeft: '5px solid #333', flex: 1, minWidth: '140px' }}><small style={{ color: '#666' }}>🎫 Ticket Médio</small><h3 style={{ color: '#333', margin: '4px 0 0' }}>R$ {ticketMedio.toFixed(2)}</h3></div>
      </div>
      {vendas.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#999' }}><div style={{ fontSize: '48px', opacity: 0.3 }}>📭</div><p>Nenhuma venda registrada nesta loja</p></div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', borderRadius: '8px', overflow: 'hidden' }}>
          <thead style={{ backgroundColor: '#f5f5f5', textAlign: 'left' }}><tr><th style={sharedStyles.td}>ID / Horário</th><th style={sharedStyles.td}>Operador</th><th style={sharedStyles.td}>Cliente</th><th style={sharedStyles.td}>Itens</th><th style={sharedStyles.td}>Método</th><th style={sharedStyles.td}>Total</th><th style={sharedStyles.td}>Status</th><th style={sharedStyles.td}>Ações</th></tr></thead>
          <tbody>
            {vendas.map((v: Venda) => (
              <tr key={v.id}>
                <td style={sharedStyles.td}><code style={{ fontSize: '10px', color: '#555' }}>{v.id}</code><br /><small style={{ color: '#888' }}>{v.horario}</small></td>
                <td style={sharedStyles.td}>{v.operador}</td>
                <td style={sharedStyles.td}><small>{v.clienteNome || '-'}</small></td>
                <td style={sharedStyles.td}><small style={{ color: '#555' }}>{v.itens.map(i => `${i.qtd}x ${i.nome}`).join(', ')}</small></td>
                <td style={sharedStyles.td}><span style={{ backgroundColor: v.metodo === 'PIX' ? '#e0f7fa' : v.metodo === 'CARTAO' ? '#e8eaf6' : v.metodo === 'FIADO' ? '#fff8e1' : '#e8f5e9', color: v.metodo === 'PIX' ? '#00838f' : v.metodo === 'CARTAO' ? '#3949ab' : v.metodo === 'FIADO' ? '#b8860b' : '#2e7d32', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: 'bold' }}>{v.metodo}</span></td>
                <td style={sharedStyles.td}><strong>R$ {v.total.toFixed(2)}</strong></td>
                <td style={sharedStyles.td}><span style={{ backgroundColor: v.status === 'CONCLUIDA' ? '#e8f5e9' : '#fff8e1', color: v.status === 'CONCLUIDA' ? '#2e7d32' : '#f57f17', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: 'bold' }}>{v.status}</span></td>
                <td style={sharedStyles.td}>{v.status === 'CONCLUIDA' && <div style={{ display: 'flex', gap: '4px' }}><button onClick={() => { if (window.confirm(`Estornar venda ${v.id}?`)) { onEstornar(v.id); } }} style={{ backgroundColor: '#c94b4b', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px' }}>Estornar</button>{onDevolver && <button onClick={() => setDevVenda(v)} style={{ backgroundColor: '#e65100', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px' }}>↩️ Devolver</button>}</div>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {devVenda && onDevolver && <ModalDevolucao venda={devVenda} onConfirmar={(itens, troca, motivo) => { onDevolver(devVenda.id, itens, troca, motivo); setDevVenda(null); }} onFechar={() => setDevVenda(null)} />}
    </div>
  );
};

// ==========================================
// ABA BI — período + exportações (admin/moderador)
// ==========================================
const AbaBI = ({ loja, historicoVendas, produtos, fornecedores, ordensServico, funcionarios, servicos, despesasFixas, despesasFlutuantes, setDespesasFixas, setDespesasFlutuantes }: any) => {
  const hoje = new Date().toISOString().slice(0, 10);
  const primeiroDiaMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
  const [de, setDe] = useState(primeiroDiaMes);
  const [ate, setAte] = useState(hoje);
  const [exportando, setExportando] = useState<string | null>(null);

  const rel: RelatorioBI = useMemo(() => calcularRelatorioPeriodo(historicoVendas, loja.id, de, ate), [historicoVendas, loja.id, de, ate]);
  const lucroLiquido = rel.lucroBruto - despesasFixas - despesasFlutuantes;

  const rodar = async (nome: string, fn: () => Promise<void> | void) => {
    setExportando(nome);
    try { await fn(); } catch (e) { alert('❌ Erro ao exportar: ' + (e as Error).message); } finally { setExportando(null); }
  };

  const fazerBackup = () => baixarArquivo(JSON.stringify({ geradoEm: new Date().toISOString(), loja, funcionarios, produtos, fornecedores, servicos, historicoVendas, ordensServico }, null, 2), 'Backup_' + loja.nome.replace(/\s+/g, '_') + '_' + carimbo() + '.json', 'application/json');

  const btnExport = (cor: string): { [k: string]: string | number } => ({ padding: '10px 14px', backgroundColor: cor, color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', opacity: exportando ? 0.6 : 1 });

  return (
    <div style={{ padding: '20px', flex: 1, overflowY: 'auto' }}>
      <h2 style={{ margin: '0 0 4px' }}>📊 Business Intelligence</h2>
      <p style={{ color: '#666', fontSize: '13px', marginBottom: '16px' }}>Filial: {loja.nome}</p>
      <div style={{ backgroundColor: '#fff', padding: '14px 16px', borderRadius: '8px', border: '1px solid #eee', marginBottom: '20px', display: 'flex', gap: '16px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: '11px', color: '#666', marginBottom: '4px', fontWeight: 'bold' }}>📈 RELATÓRIO POR PERÍODO</div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <label style={{ fontSize: '12px', color: '#555' }}>De <input type="date" value={de} onChange={e => setDe(e.target.value)} style={{ ...sharedStyles.inputForm, marginLeft: '6px' }} /></label>
            <label style={{ fontSize: '12px', color: '#555' }}>Até <input type="date" value={ate} onChange={e => setAte(e.target.value)} style={{ ...sharedStyles.inputForm, marginLeft: '6px' }} /></label>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button style={{ ...btnExport('#eee'), color: '#333' }} onClick={() => { setDe(hoje); setAte(hoje); }}>Hoje</button>
          <button style={{ ...btnExport('#eee'), color: '#333' }} onClick={() => { setDe(primeiroDiaMes); setAte(hoje); }}>Mês</button>
          <button style={{ ...btnExport('#eee'), color: '#333' }} onClick={() => { setDe(''); setAte(''); }}>Tudo</button>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '12px', margin: '0 0 20px', flexWrap: 'wrap' }}>
        <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '8px', borderLeft: '5px solid #2e7d32', flex: 1, minWidth: '150px' }}><small>🧾 Vendas</small><h3 style={{ color: '#2e7d32', margin: '5px 0 0' }}>{rel.qtdVendas}</h3></div>
        <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '8px', borderLeft: '5px solid #e65100', flex: 1, minWidth: '150px' }}><small>💰 Faturamento</small><h3 style={{ color: '#e65100', margin: '5px 0 0' }}>R$ {rel.faturamento.toFixed(2)}</h3></div>
        <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '8px', borderLeft: '5px solid #333', flex: 1, minWidth: '150px' }}><small>📈 Lucro Bruto</small><h3 style={{ color: '#333', margin: '5px 0 0' }}>R$ {rel.lucroBruto.toFixed(2)}</h3></div>
        <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '8px', borderLeft: '5px solid #6a1b9a', flex: 1, minWidth: '150px' }}><small>🎫 Ticket Médio</small><h3 style={{ color: '#6a1b9a', margin: '5px 0 0' }}>R$ {rel.ticketMedio.toFixed(2)}</h3></div>
      </div>
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <div style={{ backgroundColor: '#fff', padding: '16px', borderRadius: '8px', border: '1px solid #eee', flex: 1, minWidth: '260px' }}>
          <h4 style={{ margin: '0 0 12px' }}>💳 Por método de pagamento</h4>
          {(['DINHEIRO', 'CARTAO', 'PIX', 'FIADO'] as MetodoPagamento[]).map(m => <div key={m} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px dashed #eee' }}><span style={{ fontSize: '13px' }}>{m}</span><strong style={{ fontSize: '13px' }}>R$ {rel.porMetodo[m].toFixed(2)}</strong></div>)}
        </div>
        <div style={{ backgroundColor: '#fff', padding: '16px', borderRadius: '8px', border: '1px solid #eee', flex: 1, minWidth: '260px' }}>
          <h4 style={{ margin: '0 0 12px' }}>🏆 Top 5 itens vendidos</h4>
          {rel.topItens.length === 0 ? <p style={{ color: '#999', fontSize: '13px', margin: 0 }}>Sem vendas no período.</p> : rel.topItens.map((i, idx) => <div key={i.nome} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px dashed #eee' }}><span style={{ fontSize: '13px' }}>{idx + 1}. {i.nome} <small style={{ color: '#888' }}>({i.qtd}un)</small></span><strong style={{ fontSize: '13px' }}>R$ {i.total.toFixed(2)}</strong></div>)}
        </div>
      </div>
      <div style={{ backgroundColor: '#fff', padding: '16px', borderRadius: '8px', border: '1px solid #eee', maxWidth: '520px', marginBottom: '20px' }}>
        <h4 style={{ margin: '0 0 4px' }}>💸 Despesas Operacionais</h4>
        <p style={{ fontSize: '12px', color: '#666', margin: '0 0 10px' }}>Lucro Líquido (período): <strong style={{ color: lucroLiquido >= 0 ? '#2e7d32' : '#c62828' }}>R$ {lucroLiquido.toFixed(2)}</strong></p>
        <div style={{ display: 'flex', gap: '10px' }}>
          <label style={{ flex: 1 }}><small style={{ display: 'block', marginBottom: '4px' }}>Fixas (R$)</small><input type="number" value={despesasFixas} onChange={e => setDespesasFixas(Number(e.target.value) || 0)} style={{ ...sharedStyles.inputForm, width: '100%' }} /></label>
          <label style={{ flex: 1 }}><small style={{ display: 'block', marginBottom: '4px' }}>Flutuantes (R$)</small><input type="number" value={despesasFlutuantes} onChange={e => setDespesasFlutuantes(Number(e.target.value) || 0)} style={{ ...sharedStyles.inputForm, width: '100%' }} /></label>
        </div>
      </div>
      <div style={{ backgroundColor: '#fff8f2', padding: '16px', borderRadius: '8px', border: '1px solid #ffe0cc' }}>
        <h4 style={{ margin: '0 0 12px' }}>⬇️ Exportar</h4>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button style={btnExport('#217346')} disabled={!!exportando} onClick={() => rodar('vendas', () => exportarVendasExcel(rel, loja))}>{exportando === 'vendas' ? '⏳...' : '📗 Vendas (Excel)'}</button>
          <button style={btnExport('#217346')} disabled={!!exportando} onClick={() => rodar('balanco', () => exportarBalancoExcel(rel, loja, despesasFixas, despesasFlutuantes))}>{exportando === 'balanco' ? '⏳...' : '📗 Balanço (Excel)'}</button>
          <button style={btnExport('#217346')} disabled={!!exportando} onClick={() => rodar('estoque', () => exportarEstoqueExcel(produtos, fornecedores, loja))}>{exportando === 'estoque' ? '⏳...' : '📗 Estoque (Excel)'}</button>
          <button style={btnExport('#217346')} disabled={!!exportando} onClick={() => rodar('os', () => exportarOSExcel(ordensServico, loja))}>{exportando === 'os' ? '⏳...' : '📗 OS (Excel)'}</button>
          <button style={btnExport('#c62828')} disabled={!!exportando} onClick={() => rodar('pdf', () => exportarBalancoPDF(rel, loja, de, ate, despesasFixas, despesasFlutuantes))}>{exportando === 'pdf' ? '⏳...' : '📕 Balanço (PDF)'}</button>
          <button style={btnExport('#455a64')} onClick={fazerBackup}>💾 Backup completo (JSON)</button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// ABA PRODUTOS
// ==========================================
const AbaProdutos = ({ loja, produtos, setProdutos, fornecedores, setFornecedores }: any) => {
  const [novoProd, setNovoProd] = useState({ sku: '', codigoBarras: '', nome: '', custo: '', preco: '', estoque: '', imagem: '', fornecedor_id: fornecedores[0]?.id || 'F1', type: 'produto' as TipoItem, mediaVendaDiaria: '1.0' });
  const [novoForn, setNovoForn] = useState({ nome: '', contato: '', prazoDias: '3' });
  const [resultadosIA, setResultadosIA] = useState<ResultadoIA[] | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editVals, setEditVals] = useState({ custo: '', preco: '', estoque: '' });

  const addForn = (e: any) => {
    e.preventDefault();
    if (novoForn.nome) { setFornecedores([...fornecedores, { id: 'F_' + Date.now(), nome: sanitizar(novoForn.nome), contato: sanitizar(novoForn.contato), prazoDias: Number(novoForn.prazoDias) || 0, criadoEm: new Date().toISOString() }]); setNovoForn({ nome: '', contato: '', prazoDias: '3' }); alert('✅ Fornecedor cadastrado!'); }
  };
  const addProd = (e: any) => {
    e.preventDefault();
    if (novoProd.sku && novoProd.nome) { setProdutos([...produtos, { id: 'P_' + Date.now(), loja_id: loja.id, fornecedor_id: novoProd.fornecedor_id, type: novoProd.type, sku: sanitizar(novoProd.sku).toUpperCase(), codigoBarras: sanitizar(novoProd.codigoBarras || ''), nome: sanitizar(novoProd.nome), custo: Number(novoProd.custo) || 0, preco: Number(novoProd.preco) || 0, estoque: novoProd.type === 'servico' ? 999 : Number(novoProd.estoque) || 0, mediaVendaDiaria: Number(novoProd.mediaVendaDiaria) || 1.0, criadoEm: new Date().toISOString(), imagem: sanitizar(novoProd.imagem) }]); setNovoProd({ sku: '', codigoBarras: '', nome: '', custo: '', preco: '', estoque: '', imagem: '', fornecedor_id: fornecedores[0]?.id || 'F1', type: 'produto', mediaVendaDiaria: '1.0' }); alert('✅ Produto cadastrado!'); } else { alert('SKU e Nome são obrigatórios!'); }
  };
  const salvarEdicao = (id: string) => { setProdutos(produtos.map((p: Produto) => p.id === id ? { ...p, custo: editVals.custo !== '' ? Number(editVals.custo) : p.custo, preco: editVals.preco !== '' ? Number(editVals.preco) : p.preco, estoque: editVals.estoque !== '' ? Number(editVals.estoque) : p.estoque } : p)); setEditId(null); };
  const produtosLoja = produtos.filter((p: Produto) => p.loja_id === loja.id);

  return (
    <div style={{ padding: '20px', flex: 1, overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
        <h2 style={{ margin: 0 }}>📦 Estoque & Fornecedores</h2>
        <button onClick={() => setResultadosIA(calcularPrevisaoIA(produtosLoja, fornecedores))} style={{ padding: '8px 16px', backgroundColor: '#e65100', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>✨ Consultar IA</button>
      </div>
      {resultadosIA && <ModalIA resultados={resultadosIA} onFechar={() => setResultadosIA(null)} />}
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <form onSubmit={addForn} style={{ backgroundColor: '#f9f8f3', padding: '16px', borderRadius: '8px', border: '1px solid #e2dfd5', flex: 1, minWidth: '300px' }}>
          <h4 style={{ margin: '0 0 10px' }}>➕ Novo Fornecedor</h4>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input type="text" placeholder="Nome" value={novoForn.nome} onChange={e => setNovoForn({ ...novoForn, nome: e.target.value })} style={sharedStyles.inputForm} />
            <input type="text" placeholder="Contato" value={novoForn.contato} onChange={e => setNovoForn({ ...novoForn, contato: e.target.value })} style={sharedStyles.inputForm} />
            <input type="number" placeholder="Prazo (dias)" value={novoForn.prazoDias} onChange={e => setNovoForn({ ...novoForn, prazoDias: e.target.value })} style={{ ...sharedStyles.inputForm, maxWidth: '120px' }} />
            <button type="submit" style={{ ...sharedStyles.btnPagar, backgroundColor: '#2e7d32', flex: 'none', padding: '8px 16px' }}>💾 Salvar</button>
          </div>
        </form>
        <form onSubmit={addProd} style={{ backgroundColor: '#f9f8f3', padding: '16px', borderRadius: '8px', border: '1px solid #e2dfd5', flex: 2, minWidth: '400px' }}>
          <h4 style={{ margin: '0 0 10px' }}>➕ Novo Produto/Serviço</h4>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <select value={novoProd.type} onChange={e => setNovoProd({ ...novoProd, type: e.target.value as TipoItem })} style={sharedStyles.inputForm}><option value="produto">📦 Produto</option><option value="servico">🛠️ Serviço</option></select>
            <input type="text" placeholder="SKU" value={novoProd.sku} onChange={e => setNovoProd({ ...novoProd, sku: e.target.value })} style={sharedStyles.inputForm} />
            <input type="text" placeholder="📷 Cód. barras (opcional)" value={novoProd.codigoBarras} onChange={e => setNovoProd({ ...novoProd, codigoBarras: e.target.value })} style={sharedStyles.inputForm} />
            <input type="text" placeholder="Nome" value={novoProd.nome} onChange={e => setNovoProd({ ...novoProd, nome: e.target.value })} style={{ ...sharedStyles.inputForm, minWidth: '150px', flex: 2 }} />
            <input type="number" step="0.01" placeholder="Custo" value={novoProd.custo} onChange={e => setNovoProd({ ...novoProd, custo: e.target.value })} style={{ ...sharedStyles.inputForm, maxWidth: '90px' }} />
            <input type="number" step="0.01" placeholder="Venda R$" value={novoProd.preco} onChange={e => setNovoProd({ ...novoProd, preco: e.target.value })} style={{ ...sharedStyles.inputForm, maxWidth: '90px' }} />
            <input type="number" placeholder="Estoque" value={novoProd.estoque} onChange={e => setNovoProd({ ...novoProd, estoque: e.target.value })} style={{ ...sharedStyles.inputForm, maxWidth: '90px' }} disabled={novoProd.type === 'servico'} />
            <input type="text" placeholder="URL da Imagem (Opcional)" value={novoProd.imagem} onChange={e => setNovoProd({ ...novoProd, imagem: e.target.value })} style={{ ...sharedStyles.inputForm, minWidth: '150px', flex: 2 }} />
            <select value={novoProd.fornecedor_id} onChange={e => setNovoProd({ ...novoProd, fornecedor_id: e.target.value })} style={sharedStyles.inputForm}>{fornecedores.map((f: Fornecedor) => <option key={f.id} value={f.id}>{f.nome}</option>)}</select>
            <button type="submit" style={{ ...sharedStyles.btnPagar, backgroundColor: '#333', flex: 'none', padding: '8px 16px' }}>💾 Cadastrar</button>
          </div>
        </form>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', borderRadius: '8px', overflow: 'hidden' }}>
        <thead style={{ backgroundColor: '#f5f5f5', textAlign: 'left' }}><tr><th style={sharedStyles.td}>IMG</th><th style={sharedStyles.td}>SKU</th><th style={sharedStyles.td}>Nome</th><th style={sharedStyles.td}>Tipo</th><th style={sharedStyles.td}>Custo / Venda</th><th style={sharedStyles.td}>Estoque</th><th style={sharedStyles.td}>Ações</th></tr></thead>
        <tbody>
          {produtosLoja.map((p: Produto) => (
            <tr key={p.id}>
              <td style={sharedStyles.td}>{p.imagem ? <img src={p.imagem} alt={p.nome} style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} /> : '🚲'}</td>
              <td style={sharedStyles.td}><code>{p.sku}</code></td>
              <td style={sharedStyles.td}><strong>{p.nome}</strong></td>
              <td style={sharedStyles.td}><small style={{ backgroundColor: p.type === 'servico' ? '#e1f5fe' : '#efebe9', padding: '2px 6px', borderRadius: '3px' }}>{p.type}</small></td>
              <td style={sharedStyles.td}>{editId === p.id ? <div style={{ display: 'flex', gap: '4px' }}><input type="number" step="0.01" placeholder="C" defaultValue={p.custo} onChange={e => setEditVals({ ...editVals, custo: e.target.value })} style={{ width: '60px', padding: '3px', fontSize: '11px' }} /><input type="number" step="0.01" placeholder="V" defaultValue={p.preco} onChange={e => setEditVals({ ...editVals, preco: e.target.value })} style={{ width: '60px', padding: '3px', fontSize: '11px' }} /></div> : <small>R$ {p.custo.toFixed(2)} / <strong>R$ {p.preco.toFixed(2)}</strong></small>}</td>
              <td style={sharedStyles.td}>{editId === p.id && p.type === 'produto' ? <input type="number" placeholder="Qtd" defaultValue={p.estoque} onChange={e => setEditVals({ ...editVals, estoque: e.target.value })} style={{ width: '60px', padding: '3px', fontSize: '11px' }} /> : <small>{p.type === 'produto' ? `${p.estoque} un` : '∞'}</small>}</td>
              <td style={sharedStyles.td}>{editId === p.id ? <button onClick={() => salvarEdicao(p.id)} style={{ backgroundColor: 'green', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: '3px', cursor: 'pointer', fontSize: '11px' }}>✓</button> : <button onClick={() => { setEditId(p.id); setEditVals({ custo: p.custo.toString(), preco: p.preco.toString(), estoque: p.estoque.toString() }); }} style={{ backgroundColor: '#e0e0e0', border: 'none', padding: '4px 8px', borderRadius: '3px', cursor: 'pointer', fontSize: '11px' }}>✏️</button>}</td>
            </tr>
          ))}
          {produtosLoja.length === 0 && <tr><td colSpan={7} style={{ ...sharedStyles.td, textAlign: 'center', color: '#999', padding: '30px' }}>Nenhum produto 📭</td></tr>}
        </tbody>
      </table>
    </div>
  );
};

// ==========================================
// ABA RH
// ==========================================
const AbaRH = ({ funcionarios, setFuncionarios }: any) => {
  const [novoFunc, setNovoFunc] = useState({ nome: '', codigo: '', role: 'vendedor' as Role });
  const [editId, setEditId] = useState<string | null>(null);
  const [editVals, setEditVals] = useState({ nome: '', codigo: '', role: '' as Role | '' });
  const cadastrar = (e: any) => {
    e.preventDefault();
    if (novoFunc.nome && novoFunc.codigo && !funcionarios.some((f: Funcionario) => f.codigo === novoFunc.codigo)) { setFuncionarios([...funcionarios, { id: 'U_' + Date.now(), codigo: novoFunc.codigo, nome: sanitizar(novoFunc.nome), role: novoFunc.role, ativo: true, criadoEm: new Date().toISOString() }]); setNovoFunc({ nome: '', codigo: '', role: 'vendedor' }); alert('✅ Funcionário cadastrado!'); } else { alert('⚠️ Matrícula inválida ou duplicada!'); }
  };
  const salvarEdicao = (id: string) => { setFuncionarios(funcionarios.map((f: Funcionario) => f.id === id ? { ...f, nome: editVals.nome !== '' ? editVals.nome : f.nome, codigo: editVals.codigo !== '' ? editVals.codigo : f.codigo, role: editVals.role !== '' ? editVals.role : f.role } : f)); setEditId(null); };
  return (
    <div style={{ padding: '20px', flex: 1, overflowY: 'auto' }}>
      <h2>👥 RH - Recursos Humanos</h2>
      <form onSubmit={cadastrar} style={{ backgroundColor: '#f9f8f3', padding: '16px', borderRadius: '8px', border: '1px solid #e2dfd5', marginBottom: '20px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <input type="text" placeholder="Nome completo" value={novoFunc.nome} onChange={e => setNovoFunc({ ...novoFunc, nome: e.target.value })} style={{ ...sharedStyles.inputForm, flex: 2, minWidth: '200px' }} />
        <input type="text" placeholder="Matrícula" value={novoFunc.codigo} onChange={e => setNovoFunc({ ...novoFunc, codigo: e.target.value })} style={{ ...sharedStyles.inputForm, maxWidth: '150px' }} />
        <select value={novoFunc.role} onChange={e => setNovoFunc({ ...novoFunc, role: e.target.value as Role })} style={{ ...sharedStyles.inputForm, maxWidth: '150px' }}><option value="vendedor">Vendedor</option><option value="moderador">Moderador</option><option value="admin">Admin</option></select>
        <button type="submit" style={{ ...sharedStyles.btnPagar, backgroundColor: '#2e7d32', flex: 'none', padding: '8px 16px' }}>💾 Cadastrar</button>
      </form>
      <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', borderRadius: '8px', overflow: 'hidden' }}>
        <thead style={{ backgroundColor: '#f5f5f5', textAlign: 'left' }}><tr><th style={sharedStyles.td}>Nome</th><th style={sharedStyles.td}>Matrícula</th><th style={sharedStyles.td}>Cargo</th><th style={sharedStyles.td}>Status</th><th style={sharedStyles.td}>Ações</th></tr></thead>
        <tbody>
          {funcionarios.map((f: Funcionario) => (
            <tr key={f.id} style={{ opacity: f.ativo ? 1 : 0.5 }}>
              <td style={sharedStyles.td}>{editId === f.id ? <input type="text" placeholder={f.nome} onChange={e => setEditVals({ ...editVals, nome: e.target.value })} style={{ ...sharedStyles.inputForm, width: '100%' }} /> : <strong>{f.nome}</strong>}</td>
              <td style={sharedStyles.td}>{editId === f.id ? <input type="text" placeholder={f.codigo} onChange={e => setEditVals({ ...editVals, codigo: e.target.value })} style={{ ...sharedStyles.inputForm, width: '100px' }} /> : <code>{f.codigo}</code>}</td>
              <td style={sharedStyles.td}>{editId === f.id ? <select defaultValue={f.role} onChange={e => setEditVals({ ...editVals, role: e.target.value as Role })} style={{ ...sharedStyles.inputForm, width: '100%' }}><option value="vendedor">Vendedor</option><option value="moderador">Moderador</option><option value="admin">Admin</option></select> : <span style={{ backgroundColor: f.role === 'admin' ? '#d4af37' : f.role === 'moderador' ? '#1e3a8a' : '#2e7d32', color: '#fff', padding: '2px 8px', borderRadius: '10px', fontSize: '10px', fontWeight: 'bold' }}>{f.role.toUpperCase()}</span>}</td>
              <td style={{ ...sharedStyles.td, color: f.ativo ? 'green' : 'red', fontWeight: 'bold' }}>● {f.ativo ? 'Ativo' : 'Inativo'}</td>
              <td style={sharedStyles.td}>{editId === f.id ? <button onClick={() => salvarEdicao(f.id)} style={{ backgroundColor: 'green', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: '3px', cursor: 'pointer', fontSize: '11px' }}>✓ Salvar</button> : <div style={{ display: 'flex', gap: '4px' }}><button onClick={() => { setEditId(f.id); setEditVals({ nome: f.nome, codigo: f.codigo, role: f.role }); }} style={{ backgroundColor: '#e0e0e0', border: 'none', padding: '4px 8px', borderRadius: '3px', cursor: 'pointer', fontSize: '11px' }}>✏️</button><button onClick={() => setFuncionarios(funcionarios.map((fn: Funcionario) => fn.id === f.id ? { ...fn, ativo: !fn.ativo } : fn))} style={{ backgroundColor: f.ativo ? '#fff3e0' : '#e8f5e9', border: 'none', padding: '4px 8px', borderRadius: '3px', cursor: 'pointer', fontSize: '11px' }}>{f.ativo ? '🚫' : '✅'}</button></div>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// ==========================================
// ABA SERVIÇOS (OS)
// ==========================================
const AbaServicos = ({ servicos, setServicos }: { servicos: Servico[]; setServicos: (s: Servico[]) => void }) => {
  const [novoServico, setNovoServico] = useState({ nome: '', preco: '' });
  const [editId, setEditId] = useState<string | null>(null);
  const [editVals, setEditVals] = useState({ nome: '', preco: '' });
  const adicionar = () => {
    if (novoServico.nome && novoServico.preco) { const precoNum = parseFloat(novoServico.preco.replace(',', '.')); if (isNaN(precoNum) || precoNum <= 0) { alert('Preço inválido'); return; } setServicos([...servicos, { id: 'SVC_' + Date.now(), nome: sanitizar(novoServico.nome), preco: precoNum }]); setNovoServico({ nome: '', preco: '' }); alert('✅ Serviço adicionado!'); } else { alert('Preencha nome e preço.'); }
  };
  const salvarEdicao = (id: string) => { setServicos(servicos.map(s => s.id === id ? { ...s, nome: editVals.nome !== '' ? editVals.nome : s.nome, preco: editVals.preco !== '' ? parseFloat(editVals.preco.replace(',', '.')) : s.preco } : s)); setEditId(null); };
  return (
    <div style={{ padding: '20px', flex: 1, overflowY: 'auto' }}>
      <h2>🛠️ Gerenciar Serviços (OS)</h2>
      <div style={{ backgroundColor: '#f9f8f3', padding: '16px', borderRadius: '8px', border: '1px solid #e2dfd5', marginBottom: '20px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <input type="text" placeholder="Nome do serviço" value={novoServico.nome} onChange={e => setNovoServico({ ...novoServico, nome: e.target.value })} style={{ ...sharedStyles.inputForm, flex: 2, minWidth: '200px' }} />
        <input type="text" placeholder="Preço R$" value={novoServico.preco} onChange={e => setNovoServico({ ...novoServico, preco: e.target.value })} style={{ ...sharedStyles.inputForm, maxWidth: '120px' }} />
        <button onClick={adicionar} style={{ ...sharedStyles.btnPagar, backgroundColor: '#2e7d32', flex: 'none', padding: '8px 16px' }}>➕ Adicionar</button>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', borderRadius: '8px', overflow: 'hidden' }}>
        <thead style={{ backgroundColor: '#f5f5f5', textAlign: 'left' }}><tr><th style={sharedStyles.td}>Nome</th><th style={sharedStyles.td}>Preço</th><th style={sharedStyles.td}>Ações</th></tr></thead>
        <tbody>
          {servicos.map(s => (
            <tr key={s.id}>
              <td style={sharedStyles.td}>{editId === s.id ? <input type="text" defaultValue={s.nome} onChange={e => setEditVals({ ...editVals, nome: e.target.value })} style={{ ...sharedStyles.inputForm, width: '100%' }} /> : <strong>{s.nome}</strong>}</td>
              <td style={sharedStyles.td}>{editId === s.id ? <input type="text" defaultValue={s.preco} onChange={e => setEditVals({ ...editVals, preco: e.target.value })} style={{ ...sharedStyles.inputForm, width: '100px' }} /> : <strong>R$ {s.preco.toFixed(2)}</strong>}</td>
              <td style={sharedStyles.td}>{editId === s.id ? <button onClick={() => salvarEdicao(s.id)} style={{ backgroundColor: 'green', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: '3px', cursor: 'pointer', fontSize: '11px' }}>✓</button> : <div style={{ display: 'flex', gap: '4px' }}><button onClick={() => { setEditId(s.id); setEditVals({ nome: s.nome, preco: s.preco.toString() }); }} style={{ backgroundColor: '#e0e0e0', border: 'none', padding: '4px 8px', borderRadius: '3px', cursor: 'pointer', fontSize: '11px' }}>✏️</button><button onClick={() => confirm('Remover?') && setServicos(servicos.filter(sv => sv.id !== s.id))} style={{ backgroundColor: '#fee', color: '#c94b4b', border: 'none', padding: '4px 8px', borderRadius: '3px', cursor: 'pointer', fontSize: '11px' }}>🗑️</button></div>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// ==========================================
// ABA ORDEM DE SERVIÇO (fluxo de status) + envio ao cliente
// ==========================================
const STATUS_OS: { id: StatusOS; label: string; cor: string }[] = [
  { id: 'ABERTA', label: '🆕 Aberta', cor: '#1565c0' },
  { id: 'EM_ANDAMENTO', label: '🔧 Em andamento', cor: '#e65100' },
  { id: 'PRONTA', label: '✅ Pronta', cor: '#2e7d32' },
  { id: 'ENTREGUE', label: '📦 Entregue', cor: '#555' },
  { id: 'CANCELADA', label: '❌ Cancelada', cor: '#c62828' }
];

const AbaOS = ({ loja, usuario, ordensServico, onCriarOS, onAtualizarStatusOS }: any) => {
  const [form, setForm] = useState({ cliente: '', telefone: '', itemRecebido: '', descricaoProblema: '', valorOrcado: '', previsaoEntrega: '' });
  const [filtroStatus, setFiltroStatus] = useState<'TODAS' | StatusOS>('TODAS');
  const [enviarOS, setEnviarOS] = useState<OrdemServico | null>(null);
  const osDaLoja = ordensServico.filter((o: OrdemServico) => o.loja_id === loja.id);
  const filtradas = filtroStatus === 'TODAS' ? osDaLoja : osDaLoja.filter((o: OrdemServico) => o.status === filtroStatus);
  const criar = (e: any) => {
    e.preventDefault();
    if (!form.cliente.trim() || !form.itemRecebido.trim()) { alert('⚠️ Informe pelo menos o cliente e o item recebido.'); return; }
    const nova: OrdemServico = { id: 'OS-' + Date.now(), loja_id: loja.id, operador: usuario.nome, cliente: sanitizar(form.cliente), telefone: sanitizar(form.telefone), itemRecebido: sanitizar(form.itemRecebido), descricaoProblema: sanitizar(form.descricaoProblema), valorOrcado: Number(form.valorOrcado) || 0, status: 'ABERTA', previsaoEntrega: form.previsaoEntrega, criadoEm: new Date().toISOString(), atualizadoEm: new Date().toISOString() };
    onCriarOS(nova); setForm({ cliente: '', telefone: '', itemRecebido: '', descricaoProblema: '', valorOrcado: '', previsaoEntrega: '' }); alert(`✅ OS ${nova.id} criada!`);
  };
  const proximoStatus = (atual: StatusOS): StatusOS | null => { if (atual === 'ABERTA') return 'EM_ANDAMENTO'; if (atual === 'EM_ANDAMENTO') return 'PRONTA'; if (atual === 'PRONTA') return 'ENTREGUE'; return null; };
  return (
    <div style={{ padding: '20px', flex: 1, overflowY: 'auto' }}>
      <h2>🛠️ Ordens de Serviço - {loja.nome}</h2>
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        <form onSubmit={criar} style={{ backgroundColor: '#f9f8f3', padding: '16px', borderRadius: '8px', border: '1px solid #e2dfd5', flex: 1, minWidth: '300px' }}>
          <h4 style={{ margin: '0 0 12px' }}>➕ Nova OS</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <input type="text" placeholder="Cliente" value={form.cliente} onChange={e => setForm({ ...form, cliente: e.target.value })} style={{ ...sharedStyles.inputForm, width: '100%' }} />
            <input type="text" placeholder="Telefone / WhatsApp" value={form.telefone} onChange={e => setForm({ ...form, telefone: e.target.value })} style={{ ...sharedStyles.inputForm, width: '100%' }} />
            <input type="text" placeholder="Item (ex: Bike aro 26)" value={form.itemRecebido} onChange={e => setForm({ ...form, itemRecebido: e.target.value })} style={{ ...sharedStyles.inputForm, width: '100%' }} />
            <textarea placeholder="Descrição" value={form.descricaoProblema} onChange={e => setForm({ ...form, descricaoProblema: e.target.value })} style={{ ...sharedStyles.inputForm, width: '100%', minHeight: '70px', resize: 'vertical' }} />
            <div style={{ display: 'flex', gap: '8px' }}><input type="number" step="0.01" placeholder="Valor R$" value={form.valorOrcado} onChange={e => setForm({ ...form, valorOrcado: e.target.value })} style={{ ...sharedStyles.inputForm, flex: 1 }} /><input type="date" value={form.previsaoEntrega} onChange={e => setForm({ ...form, previsaoEntrega: e.target.value })} style={{ ...sharedStyles.inputForm, flex: 1 }} /></div>
            <button type="submit" style={{ ...sharedStyles.btnPagar, backgroundColor: '#333', width: '100%' }}>💾 Abrir OS</button>
          </div>
        </form>
        <div style={{ flex: 1.6, minWidth: '360px' }}>
          <div style={{ display: 'flex', gap: '6px', marginBottom: '12px', flexWrap: 'wrap' }}>
            <button onClick={() => setFiltroStatus('TODAS')} style={{ padding: '6px 12px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', backgroundColor: filtroStatus === 'TODAS' ? '#111' : '#eee', color: filtroStatus === 'TODAS' ? '#fff' : '#333' }}>Todas ({osDaLoja.length})</button>
            {STATUS_OS.map(s => <button key={s.id} onClick={() => setFiltroStatus(s.id)} style={{ padding: '6px 12px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', backgroundColor: filtroStatus === s.id ? s.cor : '#eee', color: filtroStatus === s.id ? '#fff' : '#333' }}>{s.label} ({osDaLoja.filter((o: OrdemServico) => o.status === s.id).length})</button>)}
          </div>
          {filtradas.length === 0 ? <div style={{ textAlign: 'center', padding: '50px 20px', color: '#999' }}>Nenhuma OS.</div> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {filtradas.map((o: OrdemServico) => {
                const info = STATUS_OS.find(x => x.id === o.status) || STATUS_OS[0];
                const prox = proximoStatus(o.status);
                return (
                  <div key={o.id} style={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #eee', borderLeft: `4px solid ${info.cor}`, padding: '12px 14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <code style={{ fontSize: '11px', color: '#666' }}>{o.id}</code>
                        <div style={{ fontWeight: 'bold', fontSize: '14px', margin: '2px 0' }}>{o.cliente} <small style={{ color: '#888', fontWeight: 'normal' }}>• {o.telefone || 's/ tel'}</small></div>
                        <div style={{ fontSize: '13px' }}>📦 {o.itemRecebido}</div>
                        {o.descricaoProblema && <div style={{ fontSize: '12px', color: '#666', marginTop: '2px' }}>{o.descricaoProblema}</div>}
                        <div style={{ fontSize: '12px', marginTop: '4px' }}><strong style={{ color: '#2e7d32' }}>R$ {o.valorOrcado.toFixed(2)}</strong>{o.previsaoEntrega && <span style={{ color: '#666' }}> • entrega: {o.previsaoEntrega}</span>}</div>
                      </div>
                      <span style={{ backgroundColor: info.cor, color: '#fff', padding: '3px 10px', borderRadius: '10px', fontSize: '10px', fontWeight: 'bold', whiteSpace: 'nowrap' }}>{info.label}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', marginTop: '10px', flexWrap: 'wrap' }}>
                      {prox && <button onClick={() => onAtualizarStatusOS(o.id, prox)} style={{ padding: '6px 12px', backgroundColor: (STATUS_OS.find(x => x.id === prox) || STATUS_OS[0]).cor, color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>Avançar → {(STATUS_OS.find(x => x.id === prox) || STATUS_OS[0]).label}</button>}
                      <button onClick={() => setEnviarOS(o)} style={{ padding: '6px 12px', backgroundColor: '#25D366', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>📤 Enviar / QR</button>
                      {o.status !== 'ENTREGUE' && o.status !== 'CANCELADA' && <button onClick={() => confirm('Cancelar esta OS?') && onAtualizarStatusOS(o.id, 'CANCELADA')} style={{ padding: '6px 12px', backgroundColor: '#fee', color: '#c62828', border: 'none', borderRadius: '5px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>Cancelar</button>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      {enviarOS && <ModalEnviarOS os={enviarOS} loja={loja} onFechar={() => setEnviarOS(null)} />}
    </div>
  );
};

// ==========================================
// ABA CLIENTES (CRM) — cadastro, observação, histórico e IA de sugestões
// ==========================================
const AbaClientes = ({ loja, clientes, setClientes, historicoVendas, produtos, fiados, onPagarFiado }: any) => {
  const [novo, setNovo] = useState({ nome: '', telefone: '', documento: '', observacao: '', aniversario: '' });
  const [editId, setEditId] = useState<string | null>(null);
  const [obsEdit, setObsEdit] = useState('');
  const [iaClienteId, setIaClienteId] = useState<string | null>(null);
  const [busca, setBusca] = useState('');

  const clientesLoja = (clientes || []).filter((c: Cliente) => c.loja_id === loja.id && (c.nome.toLowerCase().includes(busca.toLowerCase()) || (c.telefone || '').includes(busca)));

  const cadastrar = (e: any) => {
    e.preventDefault();
    const tel = validarTelefone(novo.telefone);
    if (!novo.nome.trim()) { alert('Informe o nome do cliente.'); return; }
    if (!tel) { alert('Telefone deve ter de 8 a 14 dígitos (só números).'); return; }
    if ((clientes || []).some((c: Cliente) => c.loja_id === loja.id && c.telefone === tel)) { alert('Já existe um cliente com esse telefone nesta loja.'); return; }
    setClientes([...(clientes || []), { id: 'CLI_' + Date.now(), loja_id: loja.id, nome: sanitizar(novo.nome), telefone: tel, documento: sanitizar(novo.documento), observacao: sanitizar(novo.observacao), aniversario: novo.aniversario, criadoEm: new Date().toISOString() }]);
    setNovo({ nome: '', telefone: '', documento: '', observacao: '', aniversario: '' });
    alert('✅ Cliente cadastrado!');
  };

  const salvarObs = (id: string) => { setClientes((clientes || []).map((c: Cliente) => c.id === id ? { ...c, observacao: sanitizar(obsEdit) } : c)); setEditId(null); };
  const excluir = (id: string) => { if (confirm('Remover este cliente?')) setClientes((clientes || []).filter((c: Cliente) => c.id !== id)); };

  const historicoDe = (c: Cliente) => {
    const telDig = (c.telefone || '').replace(/\D/g, '');
    return (historicoVendas || []).filter((v: Venda) => v.loja_id === loja.id && v.status === 'CONCLUIDA' && ((v.clienteTelefone && v.clienteTelefone.replace(/\D/g, '') === telDig) || (v.clienteNome && v.clienteNome.toLowerCase() === c.nome.toLowerCase())));
  };

  const sugestoes = useMemo(() => gerarSugestoesIA(iaClienteId, clientes || [], historicoVendas || [], produtos || [], loja), [iaClienteId, clientes, historicoVendas, produtos, loja]);
  const corPri = { alta: '#c62828', media: '#e65100', baixa: '#2e7d32' };

  return (
    <div style={{ padding: '20px', flex: 1, overflowY: 'auto' }}>
      <h2 style={{ margin: '0 0 4px' }}>🧑‍🤝‍🧑 Clientes (CRM)</h2>
      <p style={{ color: '#666', fontSize: '13px', marginBottom: '16px' }}>Cadastro por celular (8 a 14 dígitos, pronto pra futura integração WhatsApp), observações e sugestões inteligentes. {loja.nome}</p>

      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '18px' }}>
        <form onSubmit={cadastrar} style={{ backgroundColor: '#f9f8f3', padding: '16px', borderRadius: '8px', border: '1px solid #e2dfd5', flex: 1, minWidth: '300px' }}>
          <h4 style={{ margin: '0 0 10px' }}>➕ Novo Cliente</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <input type="text" placeholder="Nome" value={novo.nome} onChange={e => setNovo({ ...novo, nome: e.target.value })} style={{ ...sharedStyles.inputForm, width: '100%' }} />
            <input type="text" placeholder="Celular / WhatsApp (8 a 14 dígitos)" value={novo.telefone} onChange={e => setNovo({ ...novo, telefone: e.target.value })} style={{ ...sharedStyles.inputForm, width: '100%' }} />
            <input type="text" placeholder="CPF/CNPJ (opcional)" value={novo.documento} onChange={e => setNovo({ ...novo, documento: e.target.value })} style={{ ...sharedStyles.inputForm, width: '100%' }} />
            <label style={{ fontSize: '11px', color: '#666' }}>🎂 Aniversário (opcional)<input type="date" value={novo.aniversario} onChange={e => setNovo({ ...novo, aniversario: e.target.value })} style={{ ...sharedStyles.inputForm, width: '100%', marginTop: '2px' }} /></label>
            <textarea placeholder="Observação (preferências, tamanho da bike, etc.)" value={novo.observacao} onChange={e => setNovo({ ...novo, observacao: e.target.value })} style={{ ...sharedStyles.inputForm, width: '100%', minHeight: '60px', resize: 'vertical' }} />
            <button type="submit" style={{ ...sharedStyles.btnPagar, backgroundColor: '#2e7d32', width: '100%' }}>💾 Cadastrar</button>
          </div>
        </form>

        <div style={{ backgroundColor: '#fff', padding: '16px', borderRadius: '8px', border: '1px solid #eee', flex: 1.4, minWidth: '320px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
            <h4 style={{ margin: 0 }}>🧠 IA — sugestões de promoção</h4>
            <select value={iaClienteId || ''} onChange={e => setIaClienteId(e.target.value || null)} style={{ ...sharedStyles.inputForm, maxWidth: '220px' }}>
              <option value="">Visão geral da loja</option>
              {clientesLoja.map((c: Cliente) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </div>
          <p style={{ fontSize: '11px', color: '#888', margin: '0 0 8px' }}>Leitura local (sem enviar dados pra fora): cruza produtos de baixa saída com o perfil de compra do cliente.</p>
          <div style={{ maxHeight: '220px', overflowY: 'auto' }}>
            {sugestoes.length === 0 ? <p style={{ color: '#999', fontSize: '13px' }}>Sem sugestões no momento.</p> : sugestoes.map((s, i) => (
              <div key={i} style={{ borderLeft: `4px solid ${corPri[s.prioridade]}`, backgroundColor: '#fafafa', padding: '8px 10px', borderRadius: '6px', marginBottom: '6px' }}>
                <strong style={{ fontSize: '13px' }}>{s.titulo}</strong>
                <div style={{ fontSize: '12px', color: '#555' }}>{s.detalhe}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {(() => {
        const mesAtual = new Date().getMonth() + 1;
        const aniversariantes = clientesLoja.filter((c: Cliente) => c.aniversario && (Number(c.aniversario.slice(5, 7)) === mesAtual));
        if (aniversariantes.length === 0) return null;
        return (
          <div style={{ backgroundColor: '#fff8f2', border: '1px solid #ffe0cc', borderRadius: '8px', padding: '12px 14px', marginBottom: '14px' }}>
            <strong style={{ fontSize: '13px' }}>🎂 Aniversariantes do mês ({aniversariantes.length})</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
              {aniversariantes.map((c: Cliente) => (
                <a key={c.id} href={`https://wa.me/${(c.telefone.startsWith('55') ? c.telefone : '55' + c.telefone)}?text=${encodeURIComponent('Feliz aniversário, ' + c.nome + '! 🎉 Preparamos uma condição especial pra você na ' + loja.nome + '.')}`} target="_blank" rel="noreferrer" style={{ fontSize: '12px', backgroundColor: '#fff', border: '1px solid #eee', borderRadius: '20px', padding: '5px 10px', textDecoration: 'none', color: '#333' }}>
                  {c.nome} <small style={{ color: '#888' }}>({c.aniversario?.slice(8, 10)}/{c.aniversario?.slice(5, 7)})</small> 💬
                </a>
              ))}
            </div>
            <p style={{ fontSize: '11px', color: '#888', margin: '8px 0 0' }}>Clique no nome pra abrir o WhatsApp com uma mensagem de parabéns + promoção.</p>
          </div>
        );
      })()}

      <div style={{ marginBottom: '10px' }}>
        {(() => { /* 👻 CLIENTES SUMIDOS */
          const DIAS_SUMIDO = 30;
          const agoraMs = Date.now();
          const sumidos = clientesLoja.filter((c: Cliente) => {
            const telDig = (c.telefone || '').replace(/\D/g, '');
            const compras = (historicoVendas || []).filter((v: Venda) => v.loja_id === loja.id && v.status === 'CONCLUIDA' && ((v.clienteTelefone && v.clienteTelefone.replace(/\D/g, '') === telDig) || (v.clienteNome && c.nome && v.clienteNome.toLowerCase() === c.nome.toLowerCase())));
            if (compras.length === 0) return (agoraMs - new Date(c.criadoEm).getTime()) / 86400000 >= DIAS_SUMIDO;
            const ultima = Math.max(...compras.map((v: Venda) => new Date(v.dataCompleta).getTime()));
            return (agoraMs - ultima) / 86400000 >= DIAS_SUMIDO;
          });
          if (sumidos.length === 0) return null;
          return (
            <div style={{ backgroundColor: '#ede7f6', border: '1px solid #b39ddb', borderRadius: '10px', padding: '10px 14px', marginBottom: '12px' }}>
              <strong style={{ fontSize: '13px' }}>👻 Clientes sumidos há {DIAS_SUMIDO}+ dias ({sumidos.length})</strong>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                {sumidos.map((c: Cliente) => (
                  <a key={c.id} href={c.telefone ? `https://wa.me/${(c.telefone.startsWith('55') ? c.telefone : '55' + c.telefone)}?text=${encodeURIComponent('Oi, ' + c.nome + '! Sentimos sua falta na ' + loja.nome + ' — temos novidades e uma condição especial pra você voltar. 😉')}` : '#'} target="_blank" rel="noreferrer" style={{ fontSize: '12px', backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: '20px', padding: '5px 10px', textDecoration: 'none', color: '#333' }}>
                    💬 {c.nome}
                  </a>
                ))}
              </div>
            </div>
          );
        })()}
        {(() => { /* 📒 FIADO / CREDIÁRIO */
          const fiadosLoja = (fiados || []).filter((f: Fiado) => f.loja_id === loja.id && !f.quitado);
          const saldoDe = (f: Fiado) => f.valorTotal - f.pagamentos.reduce((a: number, p: PagamentoFiado) => a + p.valor, 0);
          const totalAberto = fiadosLoja.reduce((a: number, f: Fiado) => a + saldoDe(f), 0);
          if (fiadosLoja.length === 0) return null;
          return (
            <div style={{ backgroundColor: '#fff8e1', border: '1px solid #e0c36a', borderRadius: '10px', padding: '10px 14px', marginBottom: '12px' }}>
              <strong style={{ fontSize: '13px' }}>📒 Fiado em aberto ({fiadosLoja.length}) — total a receber: R$ {totalAberto.toFixed(2)}</strong>
              <div style={{ display: 'grid', gap: '6px', marginTop: '8px' }}>
                {fiadosLoja.map((f: Fiado) => (
                  <div key={f.id} style={{ backgroundColor: '#fff', borderRadius: '8px', padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', fontSize: '12px' }}>
                    <span><strong>{f.clienteNome}</strong> {f.clienteTelefone && <a href={'https://wa.me/55' + f.clienteTelefone} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>💬</a>} • venda {f.vendaId} • {new Date(f.criadoEm).toLocaleDateString('pt-BR')} • deve <strong style={{ color: '#c62828' }}>R$ {saldoDe(f).toFixed(2)}</strong> de R$ {f.valorTotal.toFixed(2)}</span>
                    <button onClick={() => { const v = window.prompt('Valor recebido de ' + f.clienteNome + ' (saldo R$ ' + saldoDe(f).toFixed(2) + '):'); if (v) onPagarFiado && onPagarFiado(f.id, Math.min(saldoDe(f), parseFloat(v.replace(',', '.')) || 0)); }} style={{ padding: '5px 10px', backgroundColor: '#2e7d32', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '11px', cursor: 'pointer', fontWeight: 'bold' }}>💵 Receber</button>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
        <input type="text" placeholder="🔍 Buscar cliente por nome ou telefone" value={busca} onChange={e => setBusca(e.target.value)} style={{ ...sharedStyles.inputForm, width: '100%', maxWidth: '360px' }} />
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', borderRadius: '8px', overflow: 'hidden' }}>
        <thead style={{ backgroundColor: '#f5f5f5', textAlign: 'left' }}><tr><th style={sharedStyles.td}>Nome</th><th style={sharedStyles.td}>Celular</th><th style={sharedStyles.td}>Doc.</th><th style={sharedStyles.td}>Compras</th><th style={sharedStyles.td}>Observação</th><th style={sharedStyles.td}>Ações</th></tr></thead>
        <tbody>
          {clientesLoja.map((c: Cliente) => {
            const hist = historicoDe(c);
            const gasto = hist.reduce((a: number, v: Venda) => a + v.total, 0);
            return (
              <tr key={c.id}>
                <td style={sharedStyles.td}><strong>{c.nome}</strong></td>
                <td style={sharedStyles.td}><code>{c.telefone}</code></td>
                <td style={sharedStyles.td}><small>{c.documento || '-'}</small></td>
                <td style={sharedStyles.td}><small>{hist.length} • R$ {gasto.toFixed(2)}</small></td>
                <td style={sharedStyles.td}>{editId === c.id ? <input type="text" defaultValue={c.observacao} onChange={e => setObsEdit(e.target.value)} style={{ ...sharedStyles.inputForm, width: '100%' }} /> : <small style={{ color: '#666' }}>{c.observacao || '-'}</small>}</td>
                <td style={sharedStyles.td}>{editId === c.id ? <button onClick={() => salvarObs(c.id)} style={{ backgroundColor: 'green', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: '3px', cursor: 'pointer', fontSize: '11px' }}>✓</button> : <div style={{ display: 'flex', gap: '4px' }}><button onClick={() => { setEditId(c.id); setObsEdit(c.observacao || ''); }} style={{ backgroundColor: '#e0e0e0', border: 'none', padding: '4px 8px', borderRadius: '3px', cursor: 'pointer', fontSize: '11px' }}>✏️</button><a href={`https://wa.me/${(c.telefone.startsWith('55') ? c.telefone : '55' + c.telefone)}`} target="_blank" rel="noreferrer" style={{ backgroundColor: '#25D366', color: '#fff', padding: '4px 8px', borderRadius: '3px', fontSize: '11px', textDecoration: 'none' }}>💬</a><button onClick={() => excluir(c.id)} style={{ backgroundColor: '#fee', color: '#c94b4b', border: 'none', padding: '4px 8px', borderRadius: '3px', cursor: 'pointer', fontSize: '11px' }}>🗑️</button></div>}</td>
              </tr>
            );
          })}
          {clientesLoja.length === 0 && <tr><td colSpan={6} style={{ ...sharedStyles.td, textAlign: 'center', color: '#999', padding: '30px' }}>Nenhum cliente cadastrado.</td></tr>}
        </tbody>
      </table>
    </div>
  );
};

// ==========================================
// ABA FOLHA DE PAGAMENTO + MINI RH — comissão sobre o LUCRO (preço − custo)
// ==========================================
const TIPOS_SALARIO: { id: TipoSalario; label: string }[] = [
  { id: 'diaria', label: 'Diária' }, { id: 'semanal', label: 'Semanal' }, { id: 'quinzenal', label: 'Quinzenal' }, { id: 'mensal', label: 'Mensal' }
];

const AbaFolha = ({ loja, funcionarios, setFuncionarios, historicoVendas, vales, onRegistrarVale, onRemoverVale, registrosPonto, onRegistrarPonto }: any) => {
  const hojeStr = new Date().toISOString().slice(0, 10);
  const trintaDias = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const [de, setDe] = useState(trintaDias);
  const [ate, setAte] = useState(hojeStr);
  const [novoVale, setNovoVale] = useState({ funcionarioId: '', valor: '', motivo: '' });
  const [pontoFunc, setPontoFunc] = useState('');

  const dentroPeriodo = (iso: string): boolean => { const t = new Date(iso).getTime(); return t >= new Date(de + 'T00:00:00').getTime() && t <= new Date(ate + 'T23:59:59').getTime(); };
  const setCampoFunc = (id: string, campo: string, valor: any) => setFuncionarios((prev: Funcionario[]) => prev.map(f => f.id === id ? { ...f, [campo]: valor } : f));
  const clampPerc = (v: number): number => Math.max(0, Math.min(80, isNaN(v) ? 0 : v));
  const BRLv = (n: number): string => 'R$ ' + n.toFixed(2);

  const folha = useMemo(() => {
    return (funcionarios || []).map((f: Funcionario) => {
      const vendasFunc = (historicoVendas || []).filter((v: Venda) => v.operador === f.nome && v.status === 'CONCLUIDA' && dentroPeriodo(v.dataCompleta));
      // COMISSAO SOBRE O LUCRO: (preco - custo) * qtd
      const lucroProdutos = vendasFunc.reduce((a: number, v: Venda) => a + v.itens.filter((i: ItemVenda) => i.type === 'produto').reduce((s: number, i: ItemVenda) => s + (i.preco - i.custo) * i.qtd, 0), 0);
      const lucroServicos = vendasFunc.reduce((a: number, v: Venda) => a + v.itens.filter((i: ItemVenda) => i.type === 'servico').reduce((s: number, i: ItemVenda) => s + (i.preco - i.custo) * i.qtd, 0), 0);
      const vendidoTotal = vendasFunc.reduce((a: number, v: Venda) => a + v.total, 0);
      const baseComissionavel = lucroProdutos + lucroServicos; // lucro total
      const perc = clampPerc(Number(f.comissaoPerc) || 0);
      const comissao = baseComissionavel * perc / 100;
      const salario = Number(f.salarioBase) || 0;
      const bonificacao = Number(f.bonificacao) || 0;
      const dividendo = Number(f.dividendo) || 0;
      const valesPeriodo = (vales || []).filter((vl: Vale) => vl.funcionarioId === f.id && dentroPeriodo(vl.data));
      const totalVales = valesPeriodo.reduce((a: number, vl: Vale) => a + vl.valor, 0);
      const totalFinal = salario + comissao + bonificacao + dividendo - totalVales;
      return { f, perc, salario, comissao, bonificacao, dividendo, totalVales, totalFinal, baseComissionavel, lucroProdutos, lucroServicos, vendidoTotal };
    });
  }, [funcionarios, historicoVendas, vales, de, ate]);

  const totalGeral = folha.reduce((a: number, l: any) => a + l.totalFinal, 0);
  const totalComissoes = folha.reduce((a: number, l: any) => a + l.comissao, 0);
  const totalValesGeral = folha.reduce((a: number, l: any) => a + l.totalVales, 0);

  const lancarVale = () => {
    const valor = parseFloat(String(novoVale.valor).replace(',', '.'));
    if (!novoVale.funcionarioId || isNaN(valor) || valor <= 0) { alert('Escolha o funcionário e um valor válido.'); return; }
    const func = funcionarios.find((f: Funcionario) => f.id === novoVale.funcionarioId); if (!func) return;
    onRegistrarVale({ id: 'VALE_' + Date.now(), funcionarioId: func.id, funcionarioNome: func.nome, loja_id: loja.id, valor, motivo: sanitizar(novoVale.motivo || 'Adiantamento'), data: new Date().toISOString() });
    setNovoVale({ funcionarioId: '', valor: '', motivo: '' }); alert('✅ Vale lançado! Projetado na folha.');
  };
  const baterPonto = (tipo: 'ENTRADA' | 'SAIDA') => {
    if (!pontoFunc) { alert('Selecione o funcionário.'); return; }
    const func = funcionarios.find((f: Funcionario) => f.id === pontoFunc); if (!func) return;
    onRegistrarPonto({ id: 'PONTO_' + Date.now(), funcionarioId: func.id, funcionarioNome: func.nome, loja_id: loja.id, tipo, horario: new Date().toISOString() });
  };
  const pontoOrdenado = [...(registrosPonto || [])].sort((a, b) => (a.horario < b.horario ? 1 : -1));

  const exportarFolhaExcel = async () => {
    try {
      const XLSX = await getXLSX();
      const ws = XLSX.utils.aoa_to_sheet([
        ['FOLHA DE PAGAMENTO - ' + loja.nome], ['Periodo', de + ' a ' + ate], ['Comissao calculada sobre o LUCRO (preco - custo)'], [],
        ['Funcionario', 'Cargo', 'Tipo Salario', 'Salario', 'Comissao %', 'Lucro Base', 'Comissao R$', 'Bonificacao DH', 'Dividendo DH', 'Vales (-)', 'TOTAL FINAL'],
        ...folha.map((l: any) => [l.f.nome, l.f.role, l.f.tipoSalario || '-', Number(l.salario.toFixed(2)), l.perc, Number(l.baseComissionavel.toFixed(2)), Number(l.comissao.toFixed(2)), Number(l.bonificacao.toFixed(2)), Number(l.dividendo.toFixed(2)), Number(l.totalVales.toFixed(2)), Number(l.totalFinal.toFixed(2))]),
        [], ['', '', '', '', '', '', '', '', '', 'TOTAL GERAL', Number(totalGeral.toFixed(2))]
      ]);
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Folha');
      XLSX.writeFile(wb, 'folha_' + loja.nome.replace(/\s+/g, '_') + '_' + de + '_a_' + ate + '.xlsx');
    } catch (e) { alert('Erro ao gerar Excel: ' + (e as Error).message); }
  };
  const exportarPontoCSV = () => {
    if (pontoOrdenado.length === 0) { alert('Nenhum registro de ponto.'); return; }
    const linhas: any[][] = [['Funcionario', 'Tipo', 'Data', 'Hora']];
    pontoOrdenado.forEach((p: RegistroPonto) => { const d = new Date(p.horario); linhas.push([p.funcionarioNome, p.tipo, d.toLocaleDateString('pt-BR'), d.toLocaleTimeString('pt-BR')]); });
    baixarArquivo('﻿' + (linhas.map(l => l.join(';')).join('\n')), 'ponto_' + loja.nome + '.csv', 'text/csv;charset=utf-8;');
  };

  const inputMini: any = { padding: '6px 8px', border: '1px solid #ddd', borderRadius: '6px', fontSize: '12px', width: '100%', boxSizing: 'border-box' };

  return (
    <div style={{ padding: '20px', flex: 1, overflowY: 'auto' }}>
      <h2 style={{ margin: '0 0 4px' }}>💵 Folha de Pagamento & Mini RH</h2>
      <p style={{ color: '#666', fontSize: '13px', marginBottom: '16px' }}>Comissão sobre o <strong>lucro</strong> (produto e serviço), salário por período, bonificação, dividendo, vale e ponto. {loja.nome}</p>
      <div style={{ backgroundColor: '#fff', padding: '14px 16px', borderRadius: '8px', border: '1px solid #eee', marginBottom: '16px', display: 'flex', gap: '12px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <div><small style={{ display: 'block', color: '#666', marginBottom: '4px' }}>📅 De</small><input type="date" value={de} onChange={e => setDe(e.target.value)} style={sharedStyles.inputForm} /></div>
        <div><small style={{ display: 'block', color: '#666', marginBottom: '4px' }}>Até</small><input type="date" value={ate} onChange={e => setAte(e.target.value)} style={sharedStyles.inputForm} /></div>
        <button onClick={exportarFolhaExcel} style={{ marginLeft: 'auto', padding: '8px 12px', backgroundColor: '#217346', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>📗 Folha (Excel)</button>
      </div>
      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
        <div style={{ backgroundColor: '#fff', padding: '14px 18px', borderRadius: '8px', borderLeft: '5px solid #2e7d32', flex: 1, minWidth: '160px' }}><small style={{ color: '#666' }}>💰 Total da Folha</small><h3 style={{ color: '#2e7d32', margin: '4px 0 0' }}>{BRLv(totalGeral)}</h3></div>
        <div style={{ backgroundColor: '#fff', padding: '14px 18px', borderRadius: '8px', borderLeft: '5px solid #e65100', flex: 1, minWidth: '160px' }}><small style={{ color: '#666' }}>📈 Total Comissões</small><h3 style={{ color: '#e65100', margin: '4px 0 0' }}>{BRLv(totalComissoes)}</h3></div>
        <div style={{ backgroundColor: '#fff', padding: '14px 18px', borderRadius: '8px', borderLeft: '5px solid #c94b4b', flex: 1, minWidth: '160px' }}><small style={{ color: '#666' }}>➖ Total Vales</small><h3 style={{ color: '#c94b4b', margin: '4px 0 0' }}>{BRLv(totalValesGeral)}</h3></div>
      </div>
      <div style={{ overflowX: 'auto', marginBottom: '20px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', borderRadius: '8px', overflow: 'hidden', minWidth: '900px' }}>
          <thead style={{ backgroundColor: '#f5f5f5', textAlign: 'left' }}><tr><th style={sharedStyles.td}>Funcionário</th><th style={sharedStyles.td}>Tipo</th><th style={sharedStyles.td}>Salário</th><th style={sharedStyles.td}>Comissão %</th><th style={sharedStyles.td}>Lucro base</th><th style={sharedStyles.td}>Comissão R$</th><th style={sharedStyles.td}>Bonif. DH</th><th style={sharedStyles.td}>Divid. DH</th><th style={sharedStyles.td}>Vales (−)</th><th style={sharedStyles.td}>TOTAL</th><th style={sharedStyles.td}>🎯 Meta mês</th></tr></thead>
          <tbody>
            {folha.map((l: any) => (
              <tr key={l.f.id} style={{ opacity: l.f.ativo ? 1 : 0.55 }}>
                <td style={sharedStyles.td}><strong>{l.f.nome}</strong><br /><small style={{ color: '#888' }}>{l.f.role}</small></td>
                <td style={sharedStyles.td}><select value={l.f.tipoSalario || 'mensal'} onChange={e => setCampoFunc(l.f.id, 'tipoSalario', e.target.value)} style={inputMini}>{TIPOS_SALARIO.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}</select></td>
                <td style={sharedStyles.td}><input type="number" step="0.01" min="0" value={l.f.salarioBase ?? ''} placeholder="0,00" onChange={e => setCampoFunc(l.f.id, 'salarioBase', Number(e.target.value) || 0)} style={{ ...inputMini, maxWidth: '90px' }} /></td>
                <td style={sharedStyles.td}><input type="number" step="0.1" min="0" max="80" value={l.f.comissaoPerc ?? ''} placeholder="0-80" onChange={e => setCampoFunc(l.f.id, 'comissaoPerc', clampPerc(parseFloat(e.target.value)))} style={{ ...inputMini, maxWidth: '70px' }} /> <small style={{ color: '#999' }}>%</small></td>
                <td style={sharedStyles.td}><small>{BRLv(l.baseComissionavel)}</small><br /><small style={{ color: '#999' }}>P {BRLv(l.lucroProdutos)} · S {BRLv(l.lucroServicos)}</small></td>
                <td style={sharedStyles.td}><strong style={{ color: '#e65100' }}>{BRLv(l.comissao)}</strong></td>
                <td style={sharedStyles.td}><input type="number" step="0.01" min="0" value={l.f.bonificacao ?? ''} placeholder="0,00" onChange={e => setCampoFunc(l.f.id, 'bonificacao', Number(e.target.value) || 0)} style={{ ...inputMini, maxWidth: '80px' }} /></td>
                <td style={sharedStyles.td}><input type="number" step="0.01" min="0" value={l.f.dividendo ?? ''} placeholder="0,00" onChange={e => setCampoFunc(l.f.id, 'dividendo', Number(e.target.value) || 0)} style={{ ...inputMini, maxWidth: '80px' }} /></td>
                <td style={{ ...sharedStyles.td, color: '#c94b4b' }}>− {BRLv(l.totalVales)}</td>
                <td style={sharedStyles.td}><strong style={{ color: l.totalFinal >= 0 ? '#2e7d32' : '#c94b4b', fontSize: '14px' }}>{BRLv(l.totalFinal)}</strong></td>
                <td style={sharedStyles.td}>
                  <input type="number" step="0.01" min="0" value={l.f.metaVenda ?? ''} placeholder="0,00" onChange={e => setCampoFunc(l.f.id, 'metaVenda', Number(e.target.value) || 0)} style={{ ...inputMini, maxWidth: '90px' }} />
                  {Number(l.f.metaVenda) > 0 && (() => { const pct = Math.min(100, (l.vendidoTotal / Number(l.f.metaVenda)) * 100); return (<div style={{ marginTop: '4px' }}><div style={{ backgroundColor: '#eee', borderRadius: '4px', height: '7px', overflow: 'hidden', width: '90px' }}><div style={{ width: pct + '%', height: '100%', backgroundColor: pct >= 100 ? '#2e7d32' : '#b8860b' }} /></div><small style={{ color: '#999', fontSize: '10px' }}>{pct.toFixed(0)}% ({BRLv(l.vendidoTotal)})</small></div>); })()}
                </td>
              </tr>
            ))}
            {folha.length === 0 && <tr><td colSpan={10} style={{ ...sharedStyles.td, textAlign: 'center', color: '#999', padding: '30px' }}>Sem funcionários.</td></tr>}
          </tbody>
          <tfoot><tr style={{ backgroundColor: '#fff8f2' }}><td style={{ ...sharedStyles.td, fontWeight: 'bold' }} colSpan={9}>TOTAL GERAL DA FOLHA</td><td style={{ ...sharedStyles.td, fontWeight: 'bold', color: '#e65100', fontSize: '15px' }}>{BRLv(totalGeral)}</td></tr></tfoot>
        </table>
      </div>
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        <div style={{ backgroundColor: '#fff', padding: '16px', borderRadius: '8px', border: '1px solid #eee', flex: 1, minWidth: '320px' }}>
          <h4 style={{ margin: '0 0 10px' }}>💸 Vale / Adiantamento</h4>
          <p style={{ fontSize: '11px', color: '#888', margin: '0 0 10px' }}>Descontado automaticamente na folha do período.</p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
            <select value={novoVale.funcionarioId} onChange={e => setNovoVale({ ...novoVale, funcionarioId: e.target.value })} style={{ ...sharedStyles.inputForm, flex: 2, minWidth: '160px' }}><option value="">-- Funcionário --</option>{funcionarios.map((f: Funcionario) => <option key={f.id} value={f.id}>{f.nome}</option>)}</select>
            <input type="text" placeholder="Valor R$" value={novoVale.valor} onChange={e => setNovoVale({ ...novoVale, valor: e.target.value })} style={{ ...sharedStyles.inputForm, maxWidth: '110px' }} />
            <input type="text" placeholder="Motivo" value={novoVale.motivo} onChange={e => setNovoVale({ ...novoVale, motivo: e.target.value })} style={{ ...sharedStyles.inputForm, flex: 1, minWidth: '120px' }} />
            <button onClick={lancarVale} style={{ ...sharedStyles.btnPagar, backgroundColor: '#c94b4b', flex: 'none', padding: '8px 16px' }}>➕ Lançar</button>
          </div>
          <div style={{ maxHeight: '160px', overflowY: 'auto' }}>
            {(vales || []).filter((v: Vale) => dentroPeriodo(v.data)).length === 0 ? <p style={{ fontSize: '12px', color: '#999', margin: 0 }}>Nenhum vale no período.</p> : (vales || []).filter((v: Vale) => dentroPeriodo(v.data)).map((v: Vale) => (
              <div key={v.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px dashed #eee', fontSize: '12px' }}>
                <span>{v.funcionarioNome} <small style={{ color: '#999' }}>• {v.motivo} • {new Date(v.data).toLocaleDateString('pt-BR')}</small></span>
                <span><strong style={{ color: '#c94b4b' }}>{BRLv(v.valor)}</strong><button onClick={() => onRemoverVale(v.id)} style={{ marginLeft: '8px', background: 'none', border: 'none', color: '#999', cursor: 'pointer' }}>✕</button></span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ backgroundColor: '#fff', padding: '16px', borderRadius: '8px', border: '1px solid #eee', flex: 1, minWidth: '320px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}><h4 style={{ margin: 0 }}>⏱️ Ponto (log de horário)</h4><button onClick={exportarPontoCSV} style={{ padding: '6px 10px', backgroundColor: '#455a64', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>⬇️ CSV</button></div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
            <select value={pontoFunc} onChange={e => setPontoFunc(e.target.value)} style={{ ...sharedStyles.inputForm, flex: 1, minWidth: '150px' }}><option value="">-- Funcionário --</option>{funcionarios.map((f: Funcionario) => <option key={f.id} value={f.id}>{f.nome}</option>)}</select>
            <button onClick={() => baterPonto('ENTRADA')} style={{ ...sharedStyles.btnPagar, backgroundColor: '#2e7d32', flex: 'none', padding: '8px 12px' }}>▶️ Início</button>
            <button onClick={() => baterPonto('SAIDA')} style={{ ...sharedStyles.btnPagar, backgroundColor: '#e65100', flex: 'none', padding: '8px 12px' }}>⏹️ Saída</button>
          </div>
          <div style={{ maxHeight: '160px', overflowY: 'auto' }}>
            {pontoOrdenado.length === 0 ? <p style={{ fontSize: '12px', color: '#999', margin: 0 }}>Nenhum registro ainda.</p> : pontoOrdenado.slice(0, 40).map((p: RegistroPonto) => { const d = new Date(p.horario); return (
              <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px dashed #eee', fontSize: '12px' }}><span>{p.funcionarioNome}</span><span><span style={{ backgroundColor: p.tipo === 'ENTRADA' ? '#e8f5e9' : '#fff3e0', color: p.tipo === 'ENTRADA' ? '#2e7d32' : '#e65100', padding: '1px 6px', borderRadius: '8px', fontSize: '10px', fontWeight: 'bold' }}>{p.tipo}</span><small style={{ color: '#666', marginLeft: '6px' }}>{d.toLocaleDateString('pt-BR')} {d.toLocaleTimeString('pt-BR')}</small></span></div>
            ); })}
          </div>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// CAIXA LITE (vendedor) — com nota PDF ao finalizar
// ==========================================
const CaixaLite = ({ usuario, loja, produtos, servicos, carrinho, onAdicionar, onRemover, onFinalizar, onGerarOrcamento, onLogout, historicoVendas, onIniciarPix, onEstornar, ordensServico, onCriarOS, onAtualizarStatusOS, emissor, clientes, onSalvarEmissor, onCadastrarCliente, onAnexarCliente, onDevolver, funcionarios }: any) => {
  const [descPerc, setDescPerc] = useState(0);
  const [acrRS, setAcrRS] = useState(0);
  const [bip, setBip] = useState('');
  const [aba, setAba] = useState<'caixa' | 'vendas' | 'resumo' | 'os'>('caixa');
  const [busca, setBusca] = useState('');
  const [orcamentoAtual, setOrcamentoAtual] = useState<Orcamento | null>(null);
  const [osAtual, setOsAtual] = useState<Venda | null>(null);
  const [notaVenda, setNotaVenda] = useState<Venda | null>(null);
  const [mostrarServico, setMostrarServico] = useState(false);
  const [servicoDesc, setServicoDesc] = useState('');
  const [servicoValor, setServicoValor] = useState('');
  const [servicoSelecionado, setServicoSelecionado] = useState('');
  const isMobile = useIsMobile();

  const prodsFiltrados = produtos.filter((p: Produto) => p.loja_id === loja.id && (p.nome.toLowerCase().includes(busca.toLowerCase()) || p.sku.toLowerCase().includes(busca.toLowerCase()) || (p.codigoBarras || '').includes(busca) || (p.categoria || '').toLowerCase().includes(busca.toLowerCase())));
  const total = carrinho.reduce((a: number, i: ItemVenda) => a + (i.preco * i.qtd), 0);

  const finalizarComNota = (metodo: MetodoPagamento) => {
    if (carrinho.length === 0) return;
    if (metodo === 'FIADO') {
      const nomeF = window.prompt('🧾 FIADO — nome do cliente:'); if (!nomeF || !nomeF.trim()) return;
      const telF = window.prompt('Telefone do cliente (8-14 dígitos, opcional):') || '';
      const v = onFinalizar('FIADO', descPerc, acrRS, nomeF, telF); if (v) { setNotaVenda(v); setDescPerc(0); setAcrRS(0); } return;
    }
    const v = onFinalizar(metodo, descPerc, acrRS); if (v) { setNotaVenda(v); setDescPerc(0); setAcrRS(0); }
  };

  const adicionarServico = () => {
    let nome = ''; let preco = 0;
    if (servicoSelecionado) { const serv = servicos.find((s: Servico) => s.id === servicoSelecionado); if (serv) { nome = serv.nome; preco = serv.preco; } }
    else { const valor = parseFloat(servicoValor.replace(',', '.')); if (!servicoDesc.trim() || isNaN(valor) || valor <= 0) { alert('Preencha descrição e valor válido.'); return; } nome = servicoDesc.trim(); preco = valor; }
    onAdicionar({ id: 'SVC_' + Date.now(), nome, preco, custo: 0, qtd: 1, type: 'servico' });
    setServicoDesc(''); setServicoValor(''); setServicoSelecionado(''); setMostrarServico(false);
  };

  const vendasDoTurno = historicoVendas.filter((v: Venda) => v.loja_id === loja.id && v.operador === usuario.nome && new Date(v.dataCompleta).toDateString() === new Date().toDateString() && v.status !== 'ESTORNADA');
  const totalVendido = vendasDoTurno.filter((v: Venda) => v.status === 'CONCLUIDA').reduce((a: number, v: Venda) => a + v.total, 0);
  const qtdVendas = vendasDoTurno.filter((v: Venda) => v.status === 'CONCLUIDA').length;

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#faf9f5' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', backgroundColor: '#333', color: '#fff' }}>
        <div><strong>📱 TERMINAL LITE</strong><div style={{ fontSize: '11px', opacity: 0.9 }}>{loja.nome}</div></div>
        <div style={{ textAlign: 'right' }}><div style={{ fontSize: '13px', fontWeight: 'bold' }}>{usuario.nome}</div><small style={{ fontSize: '10px', opacity: 0.8 }}>Turno: {qtdVendas} vendas • R$ {totalVendido.toFixed(2)}</small></div>
        <button onClick={onLogout} style={{ backgroundColor: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}>🚪 Sair</button>
      </header>
      <nav style={{ display: 'flex', backgroundColor: '#fff', borderBottom: '1px solid #eee' }}>
        {[{ id: 'caixa', label: '🛒 Caixa' }, { id: 'vendas', label: `🧾 Vendas (${vendasDoTurno.length})` }, { id: 'resumo', label: '📊 Resumo' }, { id: 'os', label: '📄 OS' }].map(item => (
          <button key={item.id} onClick={() => setAba(item.id as any)} style={{ flex: 1, padding: '12px', border: 'none', backgroundColor: aba === item.id ? '#e65100' : 'transparent', color: aba === item.id ? '#fff' : '#666', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer', borderBottom: aba === item.id ? '3px solid #333' : '3px solid transparent' }}>{item.label}</button>
        ))}
      </nav>
      {aba === 'caixa' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: isMobile ? 'column' : 'row', overflow: isMobile ? 'auto' : 'hidden' }}>
          <div style={{ flex: isMobile ? 'none' : 2, padding: '16px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
              <input type="text" placeholder="📷 Cód. barras / SKU + Enter" value={bip} onKeyDown={e => { if (e.key === 'Enter') { const cod = bip.trim(); if (!cod) return; const p = produtos.find((x: Produto) => x.loja_id === loja.id && ((x.codigoBarras && x.codigoBarras === cod) || x.sku.toUpperCase() === cod.toUpperCase())); if (p) { onAdicionar(p); setBip(''); } else { alert('❌ Código não encontrado: ' + cod); } } }} onChange={e => setBip(e.target.value)} style={{ width: '180px', padding: '12px', fontSize: '13px', border: '2px solid #b8860b', borderRadius: '10px', boxSizing: 'border-box' }} />
              <input type="text" placeholder="🔍 Buscar peças ou serviços..." value={busca} onChange={e => setBusca(e.target.value)} style={{ flex: 1, padding: '12px', fontSize: '14px', border: '2px solid #ddd', borderRadius: '10px', boxSizing: 'border-box' }} />
              <button onClick={() => setMostrarServico(!mostrarServico)} style={{ padding: '0 16px', backgroundColor: '#333', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' }}>➕ Serviço</button>
            </div>
            {mostrarServico && (
              <div style={{ backgroundColor: '#fff3e0', padding: '12px', borderRadius: '8px', marginBottom: '14px', display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                <select value={servicoSelecionado} onChange={e => setServicoSelecionado(e.target.value)} style={{ ...sharedStyles.inputForm, maxWidth: '200px' }}><option value="">-- Personalizado --</option>{servicos.map((s: Servico) => <option key={s.id} value={s.id}>{s.nome} (R$ {s.preco.toFixed(2)})</option>)}</select>
                {!servicoSelecionado && (<><input type="text" placeholder="Descrição" value={servicoDesc} onChange={e => setServicoDesc(e.target.value)} style={{ ...sharedStyles.inputForm, flex: 2, minWidth: '150px' }} /><input type="text" placeholder="Valor R$" value={servicoValor} onChange={e => setServicoValor(e.target.value)} style={{ ...sharedStyles.inputForm, maxWidth: '120px' }} /></>)}
                <button onClick={adicionarServico} style={{ ...sharedStyles.btnPagar, backgroundColor: '#2e7d32', flex: 'none', padding: '8px 16px' }}>Adicionar</button>
                <button onClick={() => setMostrarServico(false)} style={{ ...sharedStyles.btnPagar, backgroundColor: '#c94b4b', flex: 'none', padding: '8px 16px' }}>Cancelar</button>
              </div>
            )}
            <div style={{ flex: 1, display: 'grid', gridTemplateColumns: isMobile ? 'repeat(auto-fill, minmax(130px, 1fr))' : 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px', overflowY: 'auto', alignContent: 'start', maxHeight: isMobile ? '42vh' : 'none' }}>
              {prodsFiltrados.map((p: Produto) => (
                <button key={p.id} onClick={() => onAdicionar(p)} disabled={p.type === 'produto' && p.estoque <= 0} style={{ backgroundColor: '#fff', borderRadius: '10px', padding: 0, border: '1px solid #eee', textAlign: 'left', cursor: 'pointer', opacity: (p.type === 'produto' && p.estoque <= 0) ? 0.5 : 1, minHeight: '160px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                  {p.imagem ? <div style={{ width: '100%', height: '100px', backgroundImage: `url(${p.imagem})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundColor: '#f0f0f0' }} /> : <div style={{ width: '100%', height: '100px', backgroundColor: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px' }}>🚲</div>}
                  <div style={{ padding: '8px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div><div style={{ fontSize: '9px', color: '#999' }}>{p.sku}</div><strong style={{ fontSize: '12px', display: 'block', margin: '2px 0' }}>{p.nome}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}><span style={{ color: '#2e7d32', fontWeight: 'bold', fontSize: '14px' }}>R$ {p.preco.toFixed(2)}</span><small style={{ color: '#666' }}>{p.type === 'produto' ? `${p.estoque} un.` : '🛠️'}</small></div>
                  </div>
                </button>
              ))}
            </div>
          </div>
          <div style={{ flex: isMobile ? 'none' : 1, backgroundColor: '#fff', borderLeft: isMobile ? 'none' : '1px solid #eee', borderTop: isMobile ? '3px solid #e65100' : 'none', display: 'flex', flexDirection: 'column', minWidth: isMobile ? 'auto' : '280px' }}>
            <h3 style={{ padding: '16px', margin: 0, borderBottom: '1px solid #eee' }}>🛒 Cupom Atual ({carrinho.length})</h3>
            <div style={{ flex: 1, overflowY: 'auto', padding: '8px 12px', minHeight: isMobile ? '150px' : 'auto', maxHeight: isMobile ? '38vh' : 'none' }}>
              {carrinho.map((item: ItemVenda) => (
                <div key={item.id} style={{ display: 'flex', alignItems: 'center', padding: '10px 8px', backgroundColor: '#f9f9f9', borderRadius: '6px', marginBottom: '4px' }}>
                  <MiniThumb src={item.imagem} />
                  <div style={{ flex: 1 }}><strong style={{ fontSize: '13px' }}>{item.nome}</strong><br /><small>{item.qtd}x R$ {item.preco.toFixed(2)}</small></div>
                  <strong style={{ fontSize: '13px', marginRight: '8px' }}>R$ {(item.preco * item.qtd).toFixed(2)}</strong>
                  <button onClick={() => onRemover(item.id)} style={{ background: '#fee', color: '#c94b4b', border: 'none', borderRadius: '4px', width: '24px', height: '24px', cursor: 'pointer' }}>✕</button>
                </div>
              ))}
            </div>
            <div style={{ borderTop: '2px solid #eee', padding: '14px 16px', backgroundColor: '#fafafa' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', color: '#666' }}>Desconto</span>
                <input type="number" min="0" max="100" value={descPerc || ''} placeholder="0" onChange={e => setDescPerc(Math.max(0, Math.min(100, Number(e.target.value) || 0)))} style={{ width: '60px', padding: '6px', border: '1px solid #ddd', borderRadius: '6px' }} />
                <span style={{ fontSize: '12px', marginLeft: '10px' }}>➕ Acréscimo R$:</span>
                <input type="number" min="0" step="0.01" value={acrRS || ''} placeholder="0,00" onChange={e => setAcrRS(Math.max(0, Number(e.target.value) || 0))} style={{ width: '80px', padding: '6px', border: '1px solid #ddd', borderRadius: '6px' }} />
                <span style={{ fontSize: '12px', color: '#666' }}>%</span>
                {descPerc > 0 && <small style={{ color: '#c62828' }}>− R$ {(total * descPerc / 100).toFixed(2)}</small>}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '24px', fontWeight: 'bold', color: '#e65100', marginBottom: '10px' }}><span>TOTAL:</span><span>R$ {(total * (1 - descPerc / 100) + acrRS).toFixed(2)}</span></div>
              <div style={{ display: 'flex', gap: '4px', marginBottom: '6px' }}>
                <button style={{ ...sharedStyles.btnPagar, backgroundColor: '#2e7d32', fontSize: '12px' }} onClick={() => finalizarComNota('DINHEIRO')}>💵 Dinheiro</button>
                <button style={{ ...sharedStyles.btnPagar, backgroundColor: '#1565c0', fontSize: '12px' }} onClick={() => finalizarComNota('CARTAO')}>💳 Cartão</button>
                <button style={{ ...sharedStyles.btnPagar, backgroundColor: '#00838f', fontSize: '12px' }} onClick={() => { if (carrinho.length > 0) { onIniciarPix(carrinho, total, descPerc, acrRS); } }}>⚡ PIX</button>
                <button style={{ ...sharedStyles.btnPagar, backgroundColor: '#b8860b', fontSize: '12px' }} onClick={() => finalizarComNota('FIADO')}>📒 Fiado</button>
              </div>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button style={{ ...sharedStyles.btnPagar, backgroundColor: '#333', color: '#fff', flex: 1 }} onClick={() => { const o = onGerarOrcamento(); if (o) setOrcamentoAtual(o); }}>📋 Orçamento</button>
                <button style={{ ...sharedStyles.btnPagar, backgroundColor: '#6a1b9a', color: '#fff', flex: 1 }} onClick={() => { if (carrinho.length === 0) return alert('Carrinho vazio!'); setOsAtual({ id: 'OS_' + Date.now(), loja_id: loja.id, operador: usuario.nome, itens: [...carrinho], total, metodo: 'DINHEIRO', horario: new Date().toLocaleTimeString('pt-BR'), dataCompleta: new Date().toISOString(), status: 'CONCLUIDA' }); }}>📄 OS</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {aba === 'vendas' && <AbaVendas loja={loja} historicoVendas={historicoVendas} onEstornar={onEstornar} onDevolver={onDevolver} />}
      {aba === 'resumo' && (
        <div style={{ flex: 1, padding: '20px', overflowY: 'auto' }}>
          <h3 style={{ margin: '0 0 16px' }}>📊 Resumo do Turno — {usuario.nome}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '24px' }}>
            <div style={{ backgroundColor: '#fff', padding: '16px', borderRadius: '8px', borderLeft: '5px solid #e65100' }}><small style={{ color: '#666' }}>💰 Total Vendido</small><h2 style={{ color: '#e65100', margin: '4px 0 0' }}>R$ {totalVendido.toFixed(2)}</h2></div>
            <div style={{ backgroundColor: '#fff', padding: '16px', borderRadius: '8px', borderLeft: '5px solid #2e7d32' }}><small style={{ color: '#666' }}>🧾 Qtd. Vendas</small><h2 style={{ color: '#2e7d32', margin: '4px 0 0' }}>{qtdVendas}</h2></div>
            {(() => {
              const agora = new Date();
              const metaFn = (funcionarios || []).find((f: Funcionario) => f.id === usuario.id);
              const meta = Number(metaFn?.metaVenda) || Number((usuario as any).metaVenda) || 0;
              if (!meta) return null;
              const vendidoMes = (historicoVendas || []).filter((v: Venda) => v.operador === usuario.nome && v.status === 'CONCLUIDA' && new Date(v.dataCompleta).getMonth() === agora.getMonth() && new Date(v.dataCompleta).getFullYear() === agora.getFullYear()).reduce((a: number, v: Venda) => a + v.total, 0);
              const pct = Math.min(100, (vendidoMes / meta) * 100);
              return (
                <div style={{ backgroundColor: '#fff', padding: '16px', borderRadius: '8px', borderLeft: '5px solid #b8860b' }}>
                  <small style={{ color: '#666' }}>🎯 Meta do mês</small>
                  <h2 style={{ color: '#b8860b', margin: '4px 0 6px' }}>{pct.toFixed(0)}%</h2>
                  <div style={{ backgroundColor: '#eee', borderRadius: '6px', height: '10px', overflow: 'hidden' }}><div style={{ width: pct + '%', height: '100%', backgroundColor: pct >= 100 ? '#2e7d32' : '#b8860b' }} /></div>
                  <small style={{ color: '#999' }}>R$ {vendidoMes.toFixed(2)} de R$ {meta.toFixed(2)}</small>
                </div>
              );
            })()}
          </div>
          <button onClick={() => { if (confirm(`Confirma fechamento?\n\n💰 Vendas: ${qtdVendas}\n💵 Total: R$ ${totalVendido.toFixed(2)}`)) { alert('✅ Turno fechado!'); onLogout(); } }} style={{ width: '100%', padding: '12px', backgroundColor: '#e65100', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>🔒 Fechar Turno e Sair</button>
        </div>
      )}
      {aba === 'os' && <AbaOS loja={loja} usuario={usuario} ordensServico={ordensServico} onCriarOS={onCriarOS} onAtualizarStatusOS={onAtualizarStatusOS} />}
      {orcamentoAtual && <ModalOrcamento orcamento={orcamentoAtual} onFechar={() => setOrcamentoAtual(null)} />}
      {osAtual && <ModalOS venda={osAtual} onFechar={() => setOsAtual(null)} />}
      {notaVenda && <ModalNotaVenda venda={notaVenda} loja={loja} emissor={emissor} clientes={clientes} onSalvarEmissor={onSalvarEmissor} onCadastrarCliente={onCadastrarCliente} onAnexarCliente={onAnexarCliente} onFechar={() => setNotaVenda(null)} />}
    </div>
  );
};

// ==========================================
// ABA BARRIS — controle por LOTE (FIFO) + LOCACOES de chopeira
// ==========================================
const AbaBarris = ({ loja, usuario, barris, setBarris, locacoes, setLocacoes, clientes }: any) => {
  const [subAba, setSubAba] = useState<'barris' | 'locacoes'>('barris');
  const [diasAlerta, setDiasAlerta] = useState(30);
  // form barril
  const [fNumero, setFNumero] = useState(''); const [fLote, setFLote] = useState('');
  const [fSabor, setFSabor] = useState('Pilsen'); const [fLitros, setFLitros] = useState('30');
  const [fCusto, setFCusto] = useState(''); const [fPreco, setFPreco] = useState('');
  const [fRemessa, setFRemessa] = useState(''); const [fValidade, setFValidade] = useState('');
  const [fObs, setFObs] = useState('');
  // form locacao
  const [lCliente, setLCliente] = useState(''); const [lTelefone, setLTelefone] = useState('');
  const [lTipo, setLTipo] = useState<'chopeira_simples' | 'chopeira_completa' | 'barril' | 'combo'>('chopeira_completa');
  const [lBarris, setLBarris] = useState<string[]>([]);
  const [lDiaria, setLDiaria] = useState('200'); const [lCaucao, setLCaucao] = useState('300');
  const [lMulta, setLMulta] = useState('50'); const [lSaida, setLSaida] = useState('');
  const [lPrevista, setLPrevista] = useState('');

  const hoje = new Date();
  const barrisLoja = (barris || []).filter((b: Barril) => b.loja_id === loja.id);
  const locacoesLoja = (locacoes || []).filter((l: Locacao) => l.loja_id === loja.id);

  const diasParado = (b: Barril) => Math.floor((hoje.getTime() - new Date(b.dataRemessa || b.criadoEm).getTime()) / 86400000);
  const emEstoque = barrisLoja.filter((b: Barril) => b.status === 'estoque').sort((a: Barril, b: Barril) => new Date(a.dataRemessa || a.criadoEm).getTime() - new Date(b.dataRemessa || b.criadoEm).getTime()); // FIFO: lote mais antigo primeiro
  const encalhando = emEstoque.filter((b: Barril) => diasParado(b) >= diasAlerta);
  const proximoFIFO = emEstoque[0];

  const cadastrarBarril = () => {
    if (!fNumero.trim() || !fLote.trim() || !fCusto || !fPreco) { alert('Preencha número, lote, custo e preço.'); return; }
    const novo: Barril = {
      id: 'B-' + Date.now(), loja_id: loja.id, numero: sanitizar(fNumero), lote: sanitizar(fLote),
      sabor: sanitizar(fSabor) || 'Pilsen', litros: parseFloat(fLitros) || 30,
      custo: parseFloat(fCusto.replace(',', '.')) || 0, precoVenda: parseFloat(fPreco.replace(',', '.')) || 0,
      dataRemessa: fRemessa || new Date().toISOString().slice(0, 10), validade: fValidade,
      status: 'estoque', obsConcorrencia: sanitizar(fObs), criadoEm: new Date().toISOString()
    };
    setBarris((prev: Barril[]) => [novo, ...prev]);
    setFNumero(''); setFLote(''); setFCusto(''); setFPreco(''); setFRemessa(''); setFValidade(''); setFObs('');
    alert('🛢️ Barril nº ' + novo.numero + ' (lote ' + novo.lote + ') cadastrado!');
  };

  const mudarStatusBarril = (id: string, status: StatusBarril) => {
    setBarris((prev: Barril[]) => prev.map((b: Barril) => b.id === id ? { ...b, status } : b));
  };

  const abrirLocacao = () => {
    if (!lCliente.trim()) { alert('Informe o cliente.'); return; }
    if (lTelefone && !validarTelefone(lTelefone)) { alert('Telefone inválido (8 a 14 dígitos).'); return; }
    if (!lSaida || !lPrevista) { alert('Informe data de saída e devolução prevista.'); return; }
    const nova: Locacao = {
      id: 'LOC-' + Date.now(), loja_id: loja.id, operador: usuario?.nome || '', cliente: sanitizar(lCliente), telefone: lTelefone.replace(/\D/g, ''),
      tipo: lTipo, barrilIds: [...lBarris],
      valorDiaria: parseFloat(lDiaria.replace(',', '.')) || 0, caucao: parseFloat(lCaucao.replace(',', '.')) || 0, multaDia: parseFloat(lMulta.replace(',', '.')) || 0,
      dataSaida: lSaida, dataDevolucaoPrevista: lPrevista, status: 'aberta', criadoEm: new Date().toISOString()
    };
    setLocacoes((prev: Locacao[]) => [nova, ...prev]);
    setBarris((prev: Barril[]) => prev.map((b: Barril) => lBarris.includes(b.id) ? { ...b, status: 'alugado' } : b));
    setLCliente(''); setLTelefone(''); setLBarris([]); setLSaida(''); setLPrevista('');
    alert('📋 Locação aberta para ' + nova.cliente + '!');
  };

  const calcularLocacao = (l: Locacao, dataReal?: string) => {
    const fim = new Date(dataReal || new Date().toISOString().slice(0, 10));
    const ini = new Date(l.dataSaida); const prev = new Date(l.dataDevolucaoPrevista);
    const dias = Math.max(1, Math.ceil((fim.getTime() - ini.getTime()) / 86400000));
    const atraso = Math.max(0, Math.ceil((fim.getTime() - prev.getTime()) / 86400000));
    return { dias, atraso, valor: dias * l.valorDiaria + atraso * l.multaDia };
  };

  const devolverLocacao = (id: string) => {
    const l = locacoesLoja.find((x: Locacao) => x.id === id); if (!l) return;
    const dataReal = new Date().toISOString().slice(0, 10);
    const calc = calcularLocacao(l, dataReal);
    if (!window.confirm('Devolver locação de ' + l.cliente + '?\n' + calc.dias + ' diária(s)' + (calc.atraso > 0 ? ' + ' + calc.atraso + ' dia(s) de ATRASO (multa)' : '') + '\nTotal: R$ ' + calc.valor.toFixed(2))) return;
    setLocacoes((prev: Locacao[]) => prev.map((x: Locacao) => x.id === id ? { ...x, dataDevolucaoReal: dataReal, valorFinal: calc.valor, status: 'devolvida' } : x));
    setBarris((prev: Barril[]) => prev.map((b: Barril) => l.barrilIds.includes(b.id) ? { ...b, status: 'vazio_retornar' } : b));
  };

  const corStatus: any = { estoque: '#2e7d32', alugado: '#e65100', vendido: '#777', vazio_retornar: '#8e24aa' };
  const labelStatus: any = { estoque: 'EM ESTOQUE', alugado: 'ALUGADO', vendido: 'VENDIDO', vazio_retornar: 'VAZIO (retornar)' };
  const inp = { ...sharedStyles.inputForm } as any;

  return (
    <div style={{ padding: '16px', overflowY: 'auto' as const, width: '100%' }}>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '14px', flexWrap: 'wrap' as const }}>
        <button onClick={() => setSubAba('barris')} style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', backgroundColor: subAba === 'barris' ? CONFIG.corPrimaria : '#eee', color: subAba === 'barris' ? '#fff' : '#333' }}>🛢️ Barris ({barrisLoja.length})</button>
        <button onClick={() => setSubAba('locacoes')} style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', backgroundColor: subAba === 'locacoes' ? CONFIG.corPrimaria : '#eee', color: subAba === 'locacoes' ? '#fff' : '#333' }}>📋 Locações ({locacoesLoja.filter((l: Locacao) => l.status === 'aberta').length} abertas)</button>
      </div>

      {subAba === 'barris' && (<>
        {proximoFIFO && <div style={{ backgroundColor: '#e8f5e9', border: '2px solid #2e7d32', borderRadius: '10px', padding: '10px 14px', marginBottom: '10px', fontSize: '13px' }}>
          ✅ <strong>Próximo a sair (FIFO — lote mais antigo):</strong> Barril nº {proximoFIFO.numero} • Lote {proximoFIFO.lote} • {proximoFIFO.sabor} {proximoFIFO.litros}L • chegou em {proximoFIFO.dataRemessa} ({diasParado(proximoFIFO)} dias parado)
        </div>}
        {encalhando.length > 0 && <div style={{ backgroundColor: '#ffebee', border: '2px solid #c62828', borderRadius: '10px', padding: '10px 14px', marginBottom: '10px', fontSize: '13px' }}>
          🔴 <strong>{encalhando.length} barril(is) ENCALHANDO</strong> (parados há {diasAlerta}+ dias) — venda/alugue estes primeiro: {encalhando.map((b: Barril) => 'nº ' + b.numero + ' (lote ' + b.lote + ', ' + diasParado(b) + 'd)').join(' • ')}
        </div>}
        <div style={{ marginBottom: '10px', fontSize: '12px' }}>⚙️ Alerta de encalhe após <input type="number" value={diasAlerta} onChange={e => setDiasAlerta(Math.max(1, parseInt(e.target.value) || 30))} style={{ width: '60px', padding: '4px', border: '1px solid #ddd', borderRadius: '6px' }} /> dias parado</div>

        <div style={{ backgroundColor: '#fff', borderRadius: '12px', padding: '14px', marginBottom: '14px', border: '1px solid #eee' }}>
          <strong style={{ fontSize: '13px' }}>➕ Cadastrar barril (unidade física)</strong>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' as const, marginTop: '10px' }}>
            <input placeholder="Nº barril (etiqueta)" value={fNumero} onChange={e => setFNumero(e.target.value)} style={{ ...inp, width: '130px' }} />
            <input placeholder="Nº do LOTE" value={fLote} onChange={e => setFLote(e.target.value)} style={{ ...inp, width: '110px' }} />
            <select value={fSabor} onChange={e => setFSabor(e.target.value)} style={{ ...inp, width: '130px' }}>
              <option>Pilsen</option><option>IPA</option><option>Puro Malte</option>
            </select>
            <select value={fLitros} onChange={e => setFLitros(e.target.value)} style={{ ...inp, width: '80px' }}>
              <option value="30">30L</option><option value="50">50L</option>
            </select>
            <input placeholder="Custo R$" value={fCusto} onChange={e => setFCusto(e.target.value)} style={{ ...inp, width: '90px' }} />
            <input placeholder="Preço venda R$" value={fPreco} onChange={e => setFPreco(e.target.value)} style={{ ...inp, width: '110px' }} />
            <input type="date" title="Data remessa (chegada)" value={fRemessa} onChange={e => setFRemessa(e.target.value)} style={{ ...inp, width: '140px' }} />
            <input type="date" title="Validade" value={fValidade} onChange={e => setFValidade(e.target.value)} style={{ ...inp, width: '140px' }} />
            <input placeholder="Obs concorrência (ex.: Fast Chopp cobra R$...)" value={fObs} onChange={e => setFObs(e.target.value)} style={{ ...inp, flex: 1, minWidth: '200px' }} />
            <button onClick={cadastrarBarril} style={{ padding: '10px 18px', backgroundColor: CONFIG.corPrimaria, color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>Cadastrar</button>
          </div>
        </div>

        <div style={{ display: 'grid', gap: '8px' }}>
          {barrisLoja.length === 0 && <p style={{ color: '#999', fontSize: '13px' }}>Nenhum barril cadastrado nesta unidade.</p>}
          {[...barrisLoja].sort((a: Barril, b: Barril) => new Date(a.dataRemessa || a.criadoEm).getTime() - new Date(b.dataRemessa || b.criadoEm).getTime()).map((b: Barril) => (
            <div key={b.id} style={{ backgroundColor: '#fff', borderRadius: '10px', padding: '10px 14px', border: diasParado(b) >= diasAlerta && b.status === 'estoque' ? '2px solid #c62828' : '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' as const, gap: '8px' }}>
              <div style={{ fontSize: '13px' }}>
                <strong>🛢️ Nº {b.numero}</strong> • Lote <strong>{b.lote}</strong> • {b.sabor} {b.litros}L<br />
                <small style={{ color: '#666' }}>Remessa: {b.dataRemessa || '—'} ({diasParado(b)}d parado) {b.validade ? '• Validade: ' + b.validade : ''} • Custo R$ {b.custo.toFixed(2)} → Venda R$ {b.precoVenda.toFixed(2)} (lucro R$ {(b.precoVenda - b.custo).toFixed(2)}){b.obsConcorrencia ? ' • 🎯 ' + b.obsConcorrencia : ''}</small>
              </div>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' as const }}>
                <span style={{ backgroundColor: corStatus[b.status], color: '#fff', padding: '3px 8px', borderRadius: '6px', fontSize: '10px', fontWeight: 'bold' }}>{labelStatus[b.status]}</span>
                {b.status === 'estoque' && <button onClick={() => { if (window.confirm('Marcar barril nº ' + b.numero + ' como VENDIDO?\nLucro: R$ ' + (b.precoVenda - b.custo).toFixed(2))) mudarStatusBarril(b.id, 'vendido'); }} style={{ padding: '5px 10px', backgroundColor: '#2e7d32', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '11px', cursor: 'pointer', fontWeight: 'bold' }}>💰 Vender</button>}
                {b.status === 'vazio_retornar' && <button onClick={() => mudarStatusBarril(b.id, 'estoque')} style={{ padding: '5px 10px', backgroundColor: '#1565c0', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '11px', cursor: 'pointer', fontWeight: 'bold' }}>↩️ Voltou cheio</button>}
              </div>
            </div>
          ))}
        </div>
      </>)}

      {subAba === 'locacoes' && (<>
        <div style={{ backgroundColor: '#fff', borderRadius: '12px', padding: '14px', marginBottom: '14px', border: '1px solid #eee' }}>
          <strong style={{ fontSize: '13px' }}>➕ Abrir locação (chopeira / barril)</strong>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' as const, marginTop: '10px' }}>
            <input placeholder="Cliente" value={lCliente} onChange={e => setLCliente(e.target.value)} style={{ ...inp, width: '160px' }} list="clientes-dep" />
            <datalist id="clientes-dep">{(clientes || []).map((c: any) => <option key={c.id} value={c.nome} />)}</datalist>
            <input placeholder="Telefone (8-14 díg.)" value={lTelefone} onChange={e => setLTelefone(e.target.value)} style={{ ...inp, width: '140px' }} />
            <select value={lTipo} onChange={e => setLTipo(e.target.value as any)} style={{ ...inp, width: '200px' }}>
              <option value="chopeira_simples">Chopeira Simples (R$120/dia)</option>
              <option value="chopeira_completa">Chopeira Completa + CO2 (R$200/dia)</option>
              <option value="barril">Só barril</option>
              <option value="combo">Combo chopeira + barris</option>
            </select>
            <input placeholder="Diária R$" value={lDiaria} onChange={e => setLDiaria(e.target.value)} style={{ ...inp, width: '90px' }} />
            <input placeholder="Caução R$" value={lCaucao} onChange={e => setLCaucao(e.target.value)} style={{ ...inp, width: '90px' }} />
            <input placeholder="Multa/dia R$" value={lMulta} onChange={e => setLMulta(e.target.value)} style={{ ...inp, width: '100px' }} />
            <input type="date" title="Data de saída" value={lSaida} onChange={e => setLSaida(e.target.value)} style={{ ...inp, width: '140px' }} />
            <input type="date" title="Devolução prevista" value={lPrevista} onChange={e => setLPrevista(e.target.value)} style={{ ...inp, width: '140px' }} />
          </div>
          <div style={{ marginTop: '8px', fontSize: '12px' }}>
            <strong>Barris levados (FIFO sugere os mais antigos primeiro):</strong>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' as const, marginTop: '6px' }}>
              {emEstoque.map((b: Barril) => (
                <label key={b.id} style={{ border: '1px solid #ddd', borderRadius: '8px', padding: '4px 8px', cursor: 'pointer', backgroundColor: lBarris.includes(b.id) ? '#fff8e1' : '#fafafa' }}>
                  <input type="checkbox" checked={lBarris.includes(b.id)} onChange={e => setLBarris(prev => e.target.checked ? [...prev, b.id] : prev.filter(x => x !== b.id))} /> nº {b.numero} • lote {b.lote} • {b.sabor} {b.litros}L ({diasParado(b)}d)
                </label>
              ))}
              {emEstoque.length === 0 && <small style={{ color: '#999' }}>Sem barris em estoque.</small>}
            </div>
          </div>
          <button onClick={abrirLocacao} style={{ marginTop: '10px', padding: '10px 18px', backgroundColor: CONFIG.corPrimaria, color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>Abrir locação</button>
        </div>

        <div style={{ display: 'grid', gap: '8px' }}>
          {locacoesLoja.length === 0 && <p style={{ color: '#999', fontSize: '13px' }}>Nenhuma locação nesta unidade.</p>}
          {locacoesLoja.map((l: Locacao) => {
            const calc = l.status === 'aberta' ? calcularLocacao(l) : null;
            const atrasada = calc && calc.atraso > 0;
            return (
              <div key={l.id} style={{ backgroundColor: '#fff', borderRadius: '10px', padding: '10px 14px', border: atrasada ? '2px solid #c62828' : '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' as const, gap: '8px' }}>
                <div style={{ fontSize: '13px' }}>
                  <strong>{atrasada ? '🔴' : '📋'} {l.cliente}</strong> {l.telefone && <a href={'https://wa.me/55' + l.telefone} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>💬</a>} • {l.tipo.replace(/_/g, ' ')}<br />
                  <small style={{ color: '#666' }}>Saída: {l.dataSaida} • Prevista: {l.dataDevolucaoPrevista} {l.dataDevolucaoReal ? '• Devolvida: ' + l.dataDevolucaoReal + ' • Total R$ ' + (l.valorFinal || 0).toFixed(2) : ''} • Diária R$ {l.valorDiaria.toFixed(2)} • Caução R$ {l.caucao.toFixed(2)} • {l.barrilIds.length} barril(is)
                  {calc && <> • <strong>{calc.dias} diária(s){calc.atraso > 0 ? ' + ' + calc.atraso + 'd ATRASO' : ''} = R$ {calc.valor.toFixed(2)}</strong></>}</small>
                </div>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <span style={{ backgroundColor: l.status === 'aberta' ? (atrasada ? '#c62828' : '#e65100') : '#2e7d32', color: '#fff', padding: '3px 8px', borderRadius: '6px', fontSize: '10px', fontWeight: 'bold' }}>{l.status === 'aberta' ? (atrasada ? 'ATRASADA' : 'ABERTA') : 'DEVOLVIDA'}</span>
                  {l.status === 'aberta' && <button onClick={() => devolverLocacao(l.id)} style={{ padding: '5px 10px', backgroundColor: '#1565c0', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '11px', cursor: 'pointer', fontWeight: 'bold' }}>↩️ Devolver</button>}
                </div>
              </div>
            );
          })}
        </div>
      </>)}
    </div>
  );
};


// ==========================================
// PAINEL ADMIN / MODERADOR — com Clientes, Folha e nota PDF
// ==========================================
const PainelAdmin = (props: any) => {
  const [aba, setAba] = useState<'caixa' | 'vendas' | 'bi' | 'produtos' | 'barris' | 'clientes' | 'rh' | 'folha' | 'servicos' | 'os'>('caixa');
  const [busca, setBusca] = useState('');
  const [vendaPix, setVendaPix] = useState<Venda | null>(null);
  const [orcamentoAtual, setOrcamentoAtual] = useState<Orcamento | null>(null);
  const [osAtual, setOsAtual] = useState<Venda | null>(null);
  const [notaVenda, setNotaVenda] = useState<Venda | null>(null);
  const [descPerc, setDescPerc] = useState(0);
  const [acrRS, setAcrRS] = useState(0);
  const [bip, setBip] = useState('');
  const [mostrarServico, setMostrarServico] = useState(false);
  const [servicoDesc, setServicoDesc] = useState('');
  const [servicoValor, setServicoValor] = useState('');
  const [servicoSelecionado, setServicoSelecionado] = useState('');
  const isMobile = useIsMobile();

  const prods = props.produtos.filter((p: Produto) => p.loja_id === props.loja.id && (p.nome.toLowerCase().includes(busca.toLowerCase()) || p.sku.toLowerCase().includes(busca.toLowerCase()) || (p.codigoBarras || '').includes(busca) || (p.categoria || '').toLowerCase().includes(busca.toLowerCase())));
  const total = props.carrinho.reduce((a: number, i: ItemVenda) => a + (i.preco * i.qtd), 0);

  const adicionarServico = () => {
    let nome = ''; let preco = 0;
    if (servicoSelecionado) { const serv = props.servicos.find((s: Servico) => s.id === servicoSelecionado); if (serv) { nome = serv.nome; preco = serv.preco; } }
    else { const valor = parseFloat(servicoValor.replace(',', '.')); if (!servicoDesc.trim() || isNaN(valor) || valor <= 0) { alert('Preencha descrição e valor válido.'); return; } nome = servicoDesc.trim(); preco = valor; }
    props.onAdicionar({ id: 'SVC_' + Date.now(), nome, preco, custo: 0, qtd: 1, type: 'servico' });
    setServicoDesc(''); setServicoValor(''); setServicoSelecionado(''); setMostrarServico(false);
  };

  const finalizar = (metodo: MetodoPagamento) => {
    if (props.carrinho.length === 0) return alert('Carrinho vazio!');
    if (metodo === 'PIX') { setVendaPix({ id: 'TX-' + Date.now(), loja_id: props.loja.id, operador: props.usuario.nome, itens: [...props.carrinho], total: total * (1 - descPerc / 100) + acrRS, metodo: 'PIX', horario: new Date().toLocaleTimeString('pt-BR'), dataCompleta: new Date().toISOString(), status: 'PENDENTE' }); }
    else if (metodo === 'FIADO') {
      const nomeF = window.prompt('🧾 FIADO — nome do cliente:'); if (!nomeF || !nomeF.trim()) return;
      const telF = window.prompt('Telefone do cliente (8-14 dígitos, opcional):') || '';
      const v = props.onFinalizar('FIADO', descPerc, acrRS, nomeF, telF); if (v) { setNotaVenda(v); setDescPerc(0); setAcrRS(0); }
    }
    else { const v = props.onFinalizar(metodo, descPerc, acrRS); if (v) { setNotaVenda(v); setDescPerc(0); setAcrRS(0); } }
  };

  const abas = [
    { id: 'caixa', icon: '🛒', label: 'CAIXA' }, { id: 'vendas', icon: '🧾', label: 'VENDAS' }, { id: 'bi', icon: '📊', label: 'BI' }, { id: 'produtos', icon: '📦', label: 'ESTOQUE' }, { id: 'barris', icon: '🛢️', label: 'BARRIS' }, { id: 'clientes', icon: '🧑‍🤝‍🧑', label: 'CLIENTES' }, { id: 'rh', icon: '👥', label: 'RH' }, { id: 'folha', icon: '💵', label: 'FOLHA' }, { id: 'servicos', icon: '🛠️', label: 'SERVIÇOS' }, { id: 'os', icon: '📄', label: 'OS' }
  ] as const;

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#faf9f5' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', backgroundColor: '#fff', borderBottom: '1px solid #ddd', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span style={{ backgroundColor: '#e65100', color: '#fff', padding: '4px 8px', borderRadius: '4px', fontSize: '10px', fontWeight: 'bold' }}>{props.usuario.role.toUpperCase()}</span>
          <strong>{props.usuario.nome}</strong><small style={{ color: '#666' }}>• {props.loja.nome}</small>
        </div>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {abas.map(a => <button key={a.id} onClick={() => setAba(a.id)} style={{ padding: '8px 12px', border: '1px solid #ddd', borderRadius: '6px', cursor: 'pointer', backgroundColor: aba === a.id ? '#333' : 'transparent', color: aba === a.id ? '#fff' : '#333', fontWeight: 'bold', fontSize: '12px' }}>{a.icon} {a.label}</button>)}
          <button onClick={props.onLogout} style={{ padding: '8px 12px', backgroundColor: '#fee', color: '#c94b4b', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>🚪</button>
        </div>
      </header>
      <main style={{ flex: 1, display: 'flex', flexDirection: isMobile ? 'column' : 'row', overflow: isMobile ? 'auto' : 'hidden' }}>
        {aba === 'caixa' && (
          <>
            <div style={{ flex: isMobile ? 'none' : 3, padding: '16px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
                <input type="text" placeholder="📷 Cód. barras / SKU + Enter" value={bip} onKeyDown={e => { if (e.key === 'Enter') { const cod = bip.trim(); if (!cod) return; const p = props.produtos.find((x: Produto) => x.loja_id === props.loja.id && ((x.codigoBarras && x.codigoBarras === cod) || x.sku.toUpperCase() === cod.toUpperCase())); if (p) { props.onAdicionar(p); setBip(''); } else { alert('❌ Código não encontrado: ' + cod); } } }} onChange={e => setBip(e.target.value)} style={{ width: '190px', padding: '12px', fontSize: '13px', border: '2px solid #b8860b', borderRadius: '10px', boxSizing: 'border-box' }} />
                <input type="text" placeholder="🔍 Buscar produto ou serviço..." value={busca} onChange={e => setBusca(e.target.value)} style={{ flex: 1, padding: '12px', fontSize: '14px', border: '2px solid #ddd', borderRadius: '10px', boxSizing: 'border-box' }} />
                <button onClick={() => setMostrarServico(!mostrarServico)} style={{ padding: '0 16px', backgroundColor: '#333', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' }}>➕ Serviço</button>
              </div>
              {mostrarServico && (
                <div style={{ backgroundColor: '#fff3e0', padding: '12px', borderRadius: '8px', marginBottom: '14px', display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                  <select value={servicoSelecionado} onChange={e => setServicoSelecionado(e.target.value)} style={{ ...sharedStyles.inputForm, maxWidth: '200px' }}><option value="">-- Personalizado --</option>{props.servicos.map((s: Servico) => <option key={s.id} value={s.id}>{s.nome} (R$ {s.preco.toFixed(2)})</option>)}</select>
                  {!servicoSelecionado && (<><input type="text" placeholder="Descrição" value={servicoDesc} onChange={e => setServicoDesc(e.target.value)} style={{ ...sharedStyles.inputForm, flex: 2, minWidth: '150px' }} /><input type="text" placeholder="Valor R$" value={servicoValor} onChange={e => setServicoValor(e.target.value)} style={{ ...sharedStyles.inputForm, maxWidth: '120px' }} /></>)}
                  <button onClick={adicionarServico} style={{ ...sharedStyles.btnPagar, backgroundColor: '#2e7d32', flex: 'none', padding: '8px 16px' }}>Adicionar</button>
                  <button onClick={() => setMostrarServico(false)} style={{ ...sharedStyles.btnPagar, backgroundColor: '#c94b4b', flex: 'none', padding: '8px 16px' }}>Cancelar</button>
                </div>
              )}
              <div style={{ flex: 1, display: 'grid', gridTemplateColumns: isMobile ? 'repeat(auto-fill, minmax(130px, 1fr))' : 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px', overflowY: 'auto', alignContent: 'start', maxHeight: isMobile ? '42vh' : 'none' }}>
                {prods.map((p: Produto) => (
                  <button key={p.id} onClick={() => props.onAdicionar(p)} disabled={p.type === 'produto' && p.estoque <= 0} style={{ backgroundColor: '#fff', borderRadius: '10px', padding: 0, border: '1px solid #eee', textAlign: 'left', cursor: 'pointer', opacity: (p.type === 'produto' && p.estoque <= 0) ? 0.5 : 1, minHeight: '160px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    {p.imagem ? <div style={{ width: '100%', height: '100px', backgroundImage: `url(${p.imagem})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundColor: '#f0f0f0' }} /> : <div style={{ width: '100%', height: '100px', backgroundColor: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px' }}>🚲</div>}
                    <div style={{ padding: '8px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div><div style={{ fontSize: '9px', color: '#999' }}>{p.sku}</div><strong style={{ fontSize: '12px', display: 'block', margin: '2px 0' }}>{p.nome}</strong></div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}><span style={{ color: '#2e7d32', fontWeight: 'bold', fontSize: '14px' }}>R$ {p.preco.toFixed(2)}</span><small style={{ color: '#666' }}>{p.type === 'produto' ? `${p.estoque} un.` : '🛠️'}</small></div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
            <div style={{ flex: isMobile ? 'none' : 1.2, backgroundColor: '#fff', borderLeft: isMobile ? 'none' : '1px solid #eee', borderTop: isMobile ? '3px solid #e65100' : 'none', display: 'flex', flexDirection: 'column', minWidth: isMobile ? 'auto' : '300px' }}>
              <h3 style={{ padding: '14px', margin: 0, borderBottom: '1px solid #eee' }}>📋 Cupom Aberto ({props.carrinho.length})</h3>
              <div style={{ flex: 1, overflowY: 'auto', padding: '8px', minHeight: isMobile ? '150px' : 'auto', maxHeight: isMobile ? '38vh' : 'none' }}>
                {props.carrinho.map((item: ItemVenda) => (
                  <div key={item.id} style={{ display: 'flex', alignItems: 'center', backgroundColor: '#fafafa', padding: '8px', borderRadius: '6px', marginBottom: '4px' }}>
                    <MiniThumb src={item.imagem} />
                    <div style={{ flex: 1 }}><strong style={{ fontSize: '12px' }}>{item.nome}</strong><br /><small>{item.qtd}x R$ {item.preco.toFixed(2)}</small></div>
                    <strong style={{ marginRight: '8px', fontSize: '13px' }}>R$ {(item.preco * item.qtd).toFixed(2)}</strong>
                    <button onClick={() => props.onRemover(item.id)} style={{ background: '#fee', color: 'red', border: 'none', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer' }}>✕</button>
                  </div>
                ))}
              </div>
              <div style={{ padding: '16px', backgroundColor: '#fff8f2', borderTop: '1px solid #e0e0e0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span style={{ fontSize: '12px', color: '#666' }}>Desconto</span>
                  <input type="number" min="0" max="100" value={descPerc || ''} placeholder="0" onChange={e => setDescPerc(Math.max(0, Math.min(100, Number(e.target.value) || 0)))} style={{ width: '60px', padding: '6px', border: '1px solid #ddd', borderRadius: '6px' }} />
                  <span style={{ fontSize: '12px', marginLeft: '10px' }}>➕ Acréscimo R$:</span>
                  <input type="number" min="0" step="0.01" value={acrRS || ''} placeholder="0,00" onChange={e => setAcrRS(Math.max(0, Number(e.target.value) || 0))} style={{ width: '80px', padding: '6px', border: '1px solid #ddd', borderRadius: '6px' }} />
                  <span style={{ fontSize: '12px', color: '#666' }}>%</span>
                  {descPerc > 0 && <small style={{ color: '#c62828' }}>− R$ {(total * descPerc / 100).toFixed(2)}</small>}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', fontWeight: 'bold', color: '#e65100', marginBottom: '10px' }}><span>TOTAL:</span><span>R$ {(total * (1 - descPerc / 100) + acrRS).toFixed(2)}</span></div>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button style={{ ...sharedStyles.btnPagar, backgroundColor: '#2e7d32', fontSize: '12px' }} onClick={() => finalizar('DINHEIRO')}>💵 Dinheiro</button>
                  <button style={{ ...sharedStyles.btnPagar, backgroundColor: '#1565c0', fontSize: '12px' }} onClick={() => finalizar('CARTAO')}>💳 Cartão</button>
                  <button style={{ ...sharedStyles.btnPagar, backgroundColor: '#00838f', fontSize: '12px' }} onClick={() => finalizar('PIX')}>⚡ PIX</button>
                  <button style={{ ...sharedStyles.btnPagar, backgroundColor: '#b8860b', fontSize: '12px' }} onClick={() => finalizar('FIADO')}>📒 Fiado</button>
                </div>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button style={{ ...sharedStyles.btnPagar, backgroundColor: '#333', color: '#fff', flex: 1 }} onClick={() => { const o = props.onGerarOrcamento(); if (o) setOrcamentoAtual(o); }}>📋 Orçamento</button>
                  <button style={{ ...sharedStyles.btnPagar, backgroundColor: '#6a1b9a', color: '#fff', flex: 1 }} onClick={() => { if (props.carrinho.length === 0) return alert('Carrinho vazio!'); setOsAtual({ id: 'OS_' + Date.now(), loja_id: props.loja.id, operador: props.usuario.nome, itens: [...props.carrinho], total, metodo: 'DINHEIRO', horario: new Date().toLocaleTimeString('pt-BR'), dataCompleta: new Date().toISOString(), status: 'CONCLUIDA' }); }}>📄 OS</button>
                </div>
              </div>
            </div>
          </>
        )}
        {aba === 'vendas' && <AbaVendas loja={props.loja} historicoVendas={props.historicoVendas} onEstornar={props.onEstornar} onDevolver={props.onDevolver} />}
        {aba === 'bi' && <AbaBI {...props} />}
        {aba === 'produtos' && <AbaProdutos {...props} />}
        {aba === 'barris' && <AbaBarris loja={props.loja} usuario={props.usuario} barris={props.barris} setBarris={props.setBarris} locacoes={props.locacoes} setLocacoes={props.setLocacoes} clientes={props.clientes} />}
        {aba === 'clientes' && <AbaClientes loja={props.loja} clientes={props.clientes} setClientes={props.setClientes} historicoVendas={props.historicoVendas} produtos={props.produtos} fiados={props.fiados} onPagarFiado={props.onPagarFiado} />}
        {aba === 'rh' && <AbaRH {...props} />}
        {aba === 'folha' && <AbaFolha loja={props.loja} funcionarios={props.funcionarios} setFuncionarios={props.setFuncionarios} historicoVendas={props.historicoVendas} vales={props.vales} onRegistrarVale={props.onRegistrarVale} onRemoverVale={props.onRemoverVale} registrosPonto={props.registrosPonto} onRegistrarPonto={props.onRegistrarPonto} />}
        {aba === 'servicos' && <AbaServicos servicos={props.servicos} setServicos={props.setServicos} />}
        {aba === 'os' && <AbaOS loja={props.loja} usuario={props.usuario} ordensServico={props.ordensServico} onCriarOS={props.onCriarOS} onAtualizarStatusOS={props.onAtualizarStatusOS} />}
      </main>
      {vendaPix && <ModalPix venda={vendaPix} onConfirmar={() => { const v = props.onFinalizar('PIX', descPerc, acrRS); setVendaPix(null); setDescPerc(0); setAcrRS(0); if (v) setNotaVenda(v); }} onCancelar={() => setVendaPix(null)} />}
      {orcamentoAtual && <ModalOrcamento orcamento={orcamentoAtual} onFechar={() => setOrcamentoAtual(null)} />}
      {osAtual && <ModalOS venda={osAtual} onFechar={() => setOsAtual(null)} />}
      {notaVenda && <ModalNotaVenda venda={notaVenda} loja={props.loja} emissor={props.emissor} clientes={props.clientes} onSalvarEmissor={props.onSalvarEmissor} onCadastrarCliente={props.onCadastrarCliente} onAnexarCliente={props.onAnexarCliente} onFechar={() => setNotaVenda(null)} />}
    </div>
  );
};

// ==========================================
// 7. APLICAÇÃO PRINCIPAL (APP)
// ==========================================
export default function App() {
  const [isClient, setIsClient] = useState(false);
  useEffect(() => { setIsClient(true); }, []);

  const [funcionarios, setFuncionarios] = useState<Funcionario[]>(() => obterDadosLocais('FUNCIONARIOS', FUNCIONARIOS_INICIAIS));
  const [lojas] = useState<Loja[]>(LOJAS_INICIAIS);
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>(() => obterDadosLocais('FORNECEDORES', FORNECEDORES_INICIAIS));
  const [produtos, setProdutos] = useState<Produto[]>(() => obterDadosLocais('PRODUTOS', PRODUTOS_INICIAIS));
  const [historicoVendas, setHistoricoVendas] = useState<Venda[]>(() => obterDadosLocais('VENDAS', []));
  const [ordensServico, setOrdensServico] = useState<OrdemServico[]>(() => obterDadosLocais('ORDENS_SERVICO', []));
  const [servicos, setServicos] = useState<Servico[]>(() => obterDadosLocais('SERVICOS', SERVICOS_INICIAIS));
  const [clientes, setClientes] = useState<Cliente[]>(() => obterDadosLocais('CLIENTES', CLIENTES_INICIAIS));
  const [emissor, setEmissor] = useState<Emissor>(() => obterDadosLocais('EMISSOR', EMISSOR_PADRAO));
  const [vales, setVales] = useState<Vale[]>(() => obterDadosLocais('VALES', []));
  const [registrosPonto, setRegistrosPonto] = useState<RegistroPonto[]>(() => obterDadosLocais('PONTO', []));

  const [usuario, setUsuario] = useState<Funcionario | null>(() => obterDadosLocais('SESSAO', null));
  const [lojaAtiva, setLojaAtiva] = useState<Loja | null>(() => obterDadosLocais('LOJA_ATIVA', null));
  const [carrinho, setCarrinho] = useState<ItemVenda[]>(() => obterDadosLocais('CARRINHO', []));

  const [despesasFixas, setDespesasFixas] = useState(1500);
  const [despesasFlutuantes, setDespesasFlutuantes] = useState(600);

  const [vendaPixVendedor, setVendaPixVendedor] = useState<Venda | null>(null);
  const [notaVendaVendedor, setNotaVendaVendedor] = useState<Venda | null>(null);
  const [pixDescVend, setPixDescVend] = useState(0);
  const [pixAcrVend, setPixAcrVend] = useState(0);
  const [devolucoes, setDevolucoes] = useState<Devolucao[]>(() => obterDadosLocais('DEVOLUCOES', []));
  const [fiados, setFiados] = useState<Fiado[]>(() => obterDadosLocais('FIADOS', []));
  const [barris, setBarris] = useState<Barril[]>(() => obterDadosLocais('BARRIS', []));
  const [locacoes, setLocacoes] = useState<Locacao[]>(() => obterDadosLocais('LOCACOES', []));

  useEffect(() => { salvarDadosLocais('FUNCIONARIOS', funcionarios); }, [funcionarios]);
  useEffect(() => { salvarDadosLocais('FORNECEDORES', fornecedores); }, [fornecedores]);
  useEffect(() => { salvarDadosLocais('PRODUTOS', produtos); }, [produtos]);
  useEffect(() => { salvarDadosLocais('VENDAS', historicoVendas); }, [historicoVendas]);
  useEffect(() => { salvarDadosLocais('ORDENS_SERVICO', ordensServico); }, [ordensServico]);
  useEffect(() => { salvarDadosLocais('SERVICOS', servicos); }, [servicos]);
  useEffect(() => { salvarDadosLocais('CLIENTES', clientes); }, [clientes]);
  useEffect(() => { salvarDadosLocais('EMISSOR', emissor); }, [emissor]);
  useEffect(() => { salvarDadosLocais('VALES', vales); }, [vales]);
  useEffect(() => { salvarDadosLocais('PONTO', registrosPonto); }, [registrosPonto]);
  useEffect(() => { salvarDadosLocais('DEVOLUCOES', devolucoes); }, [devolucoes]);
  useEffect(() => { salvarDadosLocais('FIADOS', fiados); }, [fiados]);
  useEffect(() => { salvarDadosLocais('BARRIS', barris); }, [barris]);
  useEffect(() => { salvarDadosLocais('LOCACOES', locacoes); }, [locacoes]);
  useEffect(() => { salvarDadosLocais('SESSAO', usuario); }, [usuario]);
  useEffect(() => { salvarDadosLocais('LOJA_ATIVA', lojaAtiva); }, [lojaAtiva]);
  useEffect(() => { salvarDadosLocais('CARRINHO', carrinho); }, [carrinho]);

  const login = (codigo: string): boolean => { const conta = funcionarios.find(f => f.codigo === codigo && f.ativo); if (conta) { setUsuario(conta); return true; } alert('❌ Matrícula incorreta ou inativa.'); return false; };
  const logout = () => { setUsuario(null); setLojaAtiva(null); setCarrinho([]); setVendaPixVendedor(null); setNotaVendaVendedor(null); };

  const adicionarAoCarrinho = useCallback((item: Produto | ItemVenda) => {
    if ('type' in item && item.type === 'produto' && (item as Produto).estoque <= 0) { alert('⚠️ Sem estoque!'); return; }
    setCarrinho(prev => { const ext = prev.find(i => i.id === item.id); if (ext) return prev.map(i => i.id === item.id ? { ...i, qtd: i.qtd + 1 } : i); return [...prev, { id: item.id, nome: item.nome, preco: item.preco, custo: (item as any).custo || 0, qtd: 1, type: item.type || 'produto', imagem: (item as any).imagem }]; });
  }, []);
  const removerDoCarrinho = useCallback((id: string) => { setCarrinho(prev => prev.filter(i => i.id !== id)); }, []);

  const finalizarVenda = useCallback((metodo: MetodoPagamento, descontoPerc = 0, acrescimoRS = 0, fiadoCliente = '', fiadoTelefone = ''): Venda | null => {
    if (carrinho.length === 0 || !lojaAtiva || !usuario) return null;
    if (metodo === 'FIADO' && !fiadoCliente.trim()) { alert('Fiado precisa de um cliente!'); return null; }
    const subtotal = carrinho.reduce((a, i) => a + (i.preco * i.qtd), 0);
    const perc = Math.max(0, Math.min(100, Number(descontoPerc) || 0));
    const desconto = subtotal * perc / 100;
    const acrescimo = Math.max(0, Number(acrescimoRS) || 0);
    const transacao: Venda = { id: 'TX-' + Date.now(), loja_id: lojaAtiva.id, operador: usuario.nome, itens: [...carrinho], total: subtotal - desconto + acrescimo, metodo, horario: new Date().toLocaleTimeString('pt-BR'), dataCompleta: new Date().toISOString(), status: 'CONCLUIDA', desconto, descontoPerc: perc, acrescimo, clienteNome: fiadoCliente ? sanitizar(fiadoCliente) : undefined, clienteTelefone: fiadoTelefone ? (validarTelefone(fiadoTelefone) || undefined) : undefined };
    setProdutos(prev => prev.map(p => { const item = transacao.itens.find(i => i.id === p.id); if (item && p.type === 'produto') return { ...p, estoque: p.estoque - item.qtd }; return p; }));
    setHistoricoVendas(prev => [transacao, ...prev]); setCarrinho([]);
    if (metodo === 'FIADO') {
      const fiado: Fiado = { id: 'FIA-' + Date.now(), vendaId: transacao.id, loja_id: lojaAtiva.id, clienteNome: sanitizar(fiadoCliente), clienteTelefone: validarTelefone(fiadoTelefone || '') || '', valorTotal: transacao.total, pagamentos: [], quitado: false, criadoEm: new Date().toISOString() };
      setFiados(prev => [fiado, ...prev]);
    }
    return transacao;
  }, [carrinho, lojaAtiva, usuario]);

  const pagarFiado = useCallback((fiadoId: string, valor: number) => {
    if (!valor || valor <= 0) { alert('Valor inválido.'); return; }
    setFiados(prev => prev.map(f => {
      if (f.id !== fiadoId) return f;
      const pagamentos = [...f.pagamentos, { id: 'PGF-' + Date.now(), data: new Date().toISOString(), valor }];
      const pago = pagamentos.reduce((a, p) => a + p.valor, 0);
      return { ...f, pagamentos, quitado: pago >= f.valorTotal - 0.005 };
    }));
  }, []);

  const estornarVenda = useCallback((id: string) => {
    const venda = historicoVendas.find(v => v.id === id); if (!venda || venda.status === 'ESTORNADA') return;
    if (!confirm(`Estornar venda ${id}? Estoque será restaurado.`)) return;
    setProdutos(prev => prev.map(p => { const item = venda.itens.find(i => i.id === p.id); if (item && p.type === 'produto') { return { ...p, estoque: p.estoque + item.qtd }; } return p; }));
    setHistoricoVendas(prev => prev.map(v => v.id === id ? { ...v, status: 'ESTORNADA' as StatusVenda } : v));
    alert('✅ Venda estornada!');
  }, [historicoVendas]);

  const gerarOrcamento = useCallback((): Orcamento | null => {
    if (carrinho.length === 0 || !lojaAtiva || !usuario) return null;
    return { id: 'ORC-' + Date.now(), loja: lojaAtiva.nome, operador: usuario.nome, itens: [...carrinho], total: carrinho.reduce((a, i) => a + (i.preco * i.qtd), 0), data: new Date().toLocaleString('pt-BR'), validade: '7 dias' };
  }, [carrinho, lojaAtiva, usuario]);

  const iniciarPixVendedor = useCallback((carrinhoAtual: ItemVenda[], totalAtual: number, descontoPerc = 0, acrescimoRS = 0) => {
    if (!lojaAtiva || !usuario || carrinhoAtual.length === 0) return;
    const perc = Math.max(0, Math.min(100, Number(descontoPerc) || 0));
    setPixDescVend(perc); setPixAcrVend(Math.max(0, Number(acrescimoRS) || 0));
    setVendaPixVendedor({ id: 'TX-' + Date.now(), loja_id: lojaAtiva.id, operador: usuario.nome, itens: [...carrinhoAtual], total: totalAtual * (1 - perc / 100) + Math.max(0, Number(acrescimoRS) || 0), metodo: 'PIX', horario: new Date().toLocaleTimeString('pt-BR'), dataCompleta: new Date().toISOString(), status: 'PENDENTE' });
  }, [lojaAtiva, usuario]);

  const criarOS = useCallback((os: OrdemServico) => { setOrdensServico(prev => [os, ...prev]); }, []);
  const atualizarStatusOS = useCallback((id: string, status: StatusOS) => { setOrdensServico(prev => prev.map(o => o.id === id ? { ...o, status, atualizadoEm: new Date().toISOString() } : o)); }, []);

  // ---- RH / Clientes / Nota ----
  const registrarVale = useCallback((v: Vale) => { setVales(prev => [v, ...prev]); }, []);
  const removerVale = useCallback((id: string) => { setVales(prev => prev.filter(v => v.id !== id)); }, []);
  const registrarPonto = useCallback((p: RegistroPonto) => { setRegistrosPonto(prev => [p, ...prev]); }, []);
  const cadastrarCliente = useCallback((c: Cliente) => { setClientes(prev => prev.some(x => x.loja_id === c.loja_id && x.telefone === c.telefone) ? prev : [c, ...prev]); }, []);
  const salvarEmissor = useCallback((e: Emissor) => { setEmissor(e); }, []);
  const anexarClienteVenda = useCallback((vendaId: string, nome: string, telefone: string) => {
    setHistoricoVendas(prev => prev.map(v => v.id === vendaId ? { ...v, clienteNome: nome || v.clienteNome, clienteTelefone: telefone || v.clienteTelefone } : v));
  }, []);
  const registrarDevolucao = useCallback((vendaId: string, itensDev: { id: string; nome: string; qtd: number }[], troca: boolean, motivo: string) => {
    const venda = historicoVendas.find(v => v.id === vendaId); if (!venda) return;
    // retorna itens devolvidos ao estoque
    setProdutos(prev => prev.map(p => { const it = itensDev.find(i => i.id === p.id); if (it && p.type === 'produto') return { ...p, estoque: p.estoque + it.qtd }; return p; }));
    const valor = itensDev.reduce((a, it) => { const orig = venda.itens.find(i => i.id === it.id); return a + (orig ? orig.preco * it.qtd : 0); }, 0);
    setDevolucoes(prev => [{ id: 'DEV_' + Date.now(), vendaId, loja_id: venda.loja_id, operador: usuario?.nome || '', itens: itensDev, valor, troca, motivo, data: new Date().toISOString() }, ...prev]);
    // devolução total => marca venda como estornada (some do faturamento)
    const total = venda.itens.every(oi => { const it = itensDev.find(i => i.id === oi.id); return it && it.qtd >= oi.qtd; });
    if (total) setHistoricoVendas(prev => prev.map(v => v.id === vendaId ? { ...v, status: 'ESTORNADA' as StatusVenda } : v));
    alert(`✅ ${troca ? 'Troca' : 'Devolução'} registrada (R$ ${valor.toFixed(2)}) e estoque atualizado.`);
  }, [historicoVendas, usuario]);

  const financeiro = useMemo(() => {
    if (!lojaAtiva) return { faturamento: 0, cmv: 0, lucroBruto: 0, lucroLiquido: 0 };
    const validas = historicoVendas.filter(v => v.loja_id === lojaAtiva.id && v.status === 'CONCLUIDA');
    const faturamento = validas.reduce((a, v) => a + v.total, 0);
    const cmv = validas.reduce((a, v) => a + v.itens.reduce((sum, i) => sum + (i.custo * i.qtd), 0), 0);
    const lucroBruto = faturamento - cmv;
    return { faturamento, cmv, lucroBruto, lucroLiquido: lucroBruto - despesasFixas - despesasFlutuantes };
  }, [historicoVendas, lojaAtiva, despesasFixas, despesasFlutuantes]);

  if (!isClient) return null; // Evita erro de hidratação no Next.js (Vercel)
  if (!usuario) return <Login onLogin={login} />;
  if (!lojaAtiva) return <SeletorLoja usuario={usuario} lojas={lojas} onSelecionar={setLojaAtiva} onLogout={logout} />;

  if (usuario.role === 'vendedor') {
    return (
      <>
        <CaixaLite usuario={usuario} funcionarios={funcionarios} loja={lojaAtiva} produtos={produtos} servicos={servicos} carrinho={carrinho} onAdicionar={adicionarAoCarrinho} onRemover={removerDoCarrinho} onFinalizar={finalizarVenda} onGerarOrcamento={gerarOrcamento} onLogout={logout} historicoVendas={historicoVendas} onIniciarPix={iniciarPixVendedor} onEstornar={estornarVenda} ordensServico={ordensServico} onCriarOS={criarOS} onAtualizarStatusOS={atualizarStatusOS} emissor={emissor} clientes={clientes} onSalvarEmissor={salvarEmissor} onCadastrarCliente={cadastrarCliente} onAnexarCliente={anexarClienteVenda} onDevolver={registrarDevolucao} fiados={fiados} onPagarFiado={pagarFiado} barris={barris} setBarris={setBarris} locacoes={locacoes} setLocacoes={setLocacoes} />
        {vendaPixVendedor && <ModalPix venda={vendaPixVendedor} onConfirmar={() => { const v = finalizarVenda('PIX', pixDescVend, pixAcrVend); setVendaPixVendedor(null); setPixDescVend(0); setPixAcrVend(0); if (v) setNotaVendaVendedor(v); }} onCancelar={() => setVendaPixVendedor(null)} />}
        {notaVendaVendedor && <ModalNotaVenda venda={notaVendaVendedor} loja={lojaAtiva} emissor={emissor} clientes={clientes} onSalvarEmissor={salvarEmissor} onCadastrarCliente={cadastrarCliente} onAnexarCliente={anexarClienteVenda} onFechar={() => setNotaVendaVendedor(null)} />}
      </>
    );
  }

  return (
    <PainelAdmin usuario={usuario} loja={lojaAtiva} funcionarios={funcionarios} setFuncionarios={setFuncionarios} produtos={produtos} setProdutos={setProdutos} fornecedores={fornecedores} setFornecedores={setFornecedores} servicos={servicos} setServicos={setServicos} historicoVendas={historicoVendas} carrinho={carrinho} onAdicionar={adicionarAoCarrinho} onRemover={removerDoCarrinho} onFinalizar={finalizarVenda} onGerarOrcamento={gerarOrcamento} onLogout={logout} financeiro={financeiro} despesasFixas={despesasFixas} despesasFlutuantes={despesasFlutuantes} setDespesasFixas={setDespesasFixas} setDespesasFlutuantes={setDespesasFlutuantes} onEstornar={estornarVenda} ordensServico={ordensServico} onCriarOS={criarOS} onAtualizarStatusOS={atualizarStatusOS} clientes={clientes} setClientes={setClientes} vales={vales} onRegistrarVale={registrarVale} onRemoverVale={removerVale} registrosPonto={registrosPonto} onRegistrarPonto={registrarPonto} emissor={emissor} onSalvarEmissor={salvarEmissor} onCadastrarCliente={cadastrarCliente} onAnexarCliente={anexarClienteVenda} onDevolver={registrarDevolucao} />
  );
}
