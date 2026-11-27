const URL_API = 'https://ac-es8-2026-2-bertodo.onrender.com/pacientes';

const formulario = document.getElementById('form-paciente');
const tabela = document.getElementById('tabela-pacientes');
const mensagem = document.getElementById('mensagem');
const mensagemCarregando = document.getElementById('carregando');
const campoId = document.getElementById('id');
const campoNome = document.getElementById('nome');
const campoEmail = document.getElementById('email');
const campoNascimento = document.getElementById('nascimento');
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

function renderizarTabela(pacientes) {
  tabela.innerHTML = '';
  pacientes.forEach((paciente) => {
    const linha = document.createElement('tr');
    
    linha.innerHTML = `
      <td>${paciente.nome}</td>
      <td>${paciente.email}</td>
      <td>${formatarData(paciente.nascimento)}</td>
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
    mostrarMensagem('Erro ao carregar pacientes. Verificar servidor');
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
    throw new Error(erroDaApi.erro || 'Erro ao guardar o paciente');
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