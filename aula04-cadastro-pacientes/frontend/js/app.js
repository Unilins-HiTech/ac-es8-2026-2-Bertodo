const URL_API = 'https://ac-es8-2026-2-bertodo.onrender.com/pacientes';

const formulario = document.getElementById('form-paciente');
const tabela = document.getElementById('tabela-pacientes');
const mensagem = document.getElementById('mensagem');
const mensagemCarregando = document.getElementById('carregando');
const campoId = document.getElementById('id');
const campoNome = document.getElementById('nome');
const campoEmail = document.getElementById('email');
const campoNascimento = document.getElementById('nascimento');
const campoCep = document.getElementById('cep');
const campoLogradouro = document.getElementById('logradouro');
const campoBairro = document.getElementById('bairro');
const campoCidade = document.getElementById('cidade');
const campoUf = document.getElementById('uf');
const botaoSalvar = document.getElementById('btn-salvar');
const botaoCancelar = document.getElementById('btn-cancelar');

function formatarData(dataISO) {
  const [ano, mes, dia] = dataISO.split('-');
  return `${dia}/${mes}/${ano}`;
}

function mostrarMensagem(texto, tipo = 'danger') {
  mensagem.innerHTML = '';
  const alerta = document.createElement('div');
  alerta.className = `alert alert-${tipo}`;
  alerta.textContent = texto;
  mensagem.appendChild(alerta);
}

async function buscarCep() {
  const cepLimpo = campoCep.value.replace(/\D/g, '');
  if (cepLimpo.length !== 8) return;

  try {
    const resposta = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
    const dados = await resposta.json();

    if (dados.erro) {
      mostrarMensagem('CEP não encontrado.', 'warning');
      return;
    }

    campoLogradouro.value = dados.logradouro || '';
    campoBairro.value = dados.bairro || '';
    campoCidade.value = dados.localidade || '';
    campoUf.value = dados.uf || '';
  } catch (erro) {
    mostrarMensagem('Erro ao consultar o ViaCEP.');
  }
}

campoCep.addEventListener('blur', buscarCep);

function formatarEndereco(p) {
  if (!p.logradouro && !p.cidade) return '-';
  return `${p.logradouro || ''}${p.bairro ? ', ' + p.bairro : ''}${p.cidade ? ' — ' + p.cidade + '/' + (p.uf || '') : ''}`;
}

function renderizarTabela(pacientes) {
  tabela.innerHTML = '';
  pacientes.forEach((paciente) => {
    const linha = document.createElement('tr');

    linha.innerHTML = `
      <td>${paciente.nome}</td>
      <td>${paciente.email}</td>
      <td>${formatarData(paciente.nascimento)}</td>
      <td>${formatarEndereco(paciente)}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-2" onclick='iniciarEdicao(${JSON.stringify(paciente)})'>Editar</button>
        <button class="btn btn-sm btn-outline-danger" onclick="excluirPaciente(${paciente.id})">Excluir</button>
      </td>
    `;
    tabela.appendChild(linha);
  });
}

window.iniciarEdicao = function(paciente) {
  campoId.value = paciente.id;
  campoNome.value = paciente.nome;
  campoEmail.value = paciente.email;
  campoNascimento.value = paciente.nascimento;
  campoCep.value = paciente.cep || '';
  campoLogradouro.value = paciente.logradouro || '';
  campoBairro.value = paciente.bairro || '';
  campoCidade.value = paciente.cidade || '';
  campoUf.value = paciente.uf || '';
  botaoSalvar.textContent = 'Atualizar';
  botaoCancelar.classList.remove('d-none');
};

function limparFormulario() {
  formulario.reset();
  campoId.value = '';
  botaoSalvar.textContent = 'Salvar';
  botaoCancelar.classList.add('d-none');
}

async function listarPacientes() {
  try {
    const resposta = await fetch(URL_API);
    const pacientes = await resposta.json();
    renderizarTabela(pacientes);
    mensagemCarregando.style.display = 'none';
  } catch (erro) {
    mostrarMensagem('Erro ao carregar pacientes. O servidor está rodando?');
  }
}

async function salvarPaciente(dados, id) {
  const metodo = id ? 'PUT' : 'POST';
  const url = id ? `${URL_API}/${id}` : URL_API;

  const resposta = await fetch(url, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  });

  if (!resposta.ok) {
    const erroDaApi = await resposta.json();
    throw new Error(erroDaApi.erro || 'Erro ao salvar o paciente');
  }
}

window.excluirPaciente = async function(id) {
  if (!confirm('Deseja excluir este paciente?')) return;
  try {
    await fetch(`${URL_API}/${id}`, { method: 'DELETE' });
    listarPacientes();
  } catch (erro) {
    mostrarMensagem('Não foi possível excluir.');
  }
};

formulario.addEventListener('submit', async (event) => {
  event.preventDefault();
  const dados = {
    nome: campoNome.value,
    email: campoEmail.value,
    nascimento: campoNascimento.value,
    cep: campoCep.value,
    logradouro: campoLogradouro.value,
    bairro: campoBairro.value,
    cidade: campoCidade.value,
    uf: campoUf.value,
  };

  try {
    await salvarPaciente(dados, campoId.value);
    mostrarMensagem('Paciente salvo com sucesso!', 'success');
    limparFormulario();
    listarPacientes();
  } catch (erro) {
    mostrarMensagem(erro.message);
  }
});

botaoCancelar.addEventListener('click', limparFormulario);

listarPacientes();