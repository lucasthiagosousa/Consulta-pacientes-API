// server.js - VERSÃO FINAL E CORRIGIDA

const express = require('express');
const sql = require('mssql');
const cors = require('cors');

const app = express();
const port = 3000;

app.use(cors());

// --- DADOS DE ACESSO AO BANCO (sem alterações) ---
const dbConfig = {
    user: 'acia',
    password: '@lf@Ia2025',
    server: '192.168.5.162',
    database: 'AlfaClinicDemo',
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

// --- ROTA DE PESQUISA ATUALIZADA ---
app.get('/pesquisar', async (req, res) => {
    const codigoPaciente = req.query.codigo;

    if (!codigoPaciente) {
        return res.status(400).json({ error: 'O código do paciente é obrigatório.' });
    }

    try {
        await sql.connect(dbConfig);

        // --- A NOVA CONSULTA SQL ---
        // Esta consulta faz a "mágica":
        // 1. Usa os nomes de colunas corretos (Pac_Nome, Pac_CPF, etc.).
        // 2. Usa "AS" para renomear as colunas para o que o JavaScript espera (fullName, cpf, etc.).
        // 3. Usa "LEFT JOIN" para buscar as descrições em outras tabelas.
       const result = await sql.query`
               SELECT
                   p.Pac_Codigo AS patientCode,
                   p.Pac_Nome AS fullName,
                   p.Pac_Nascimento AS dob,
                   p.Pac_CPF AS cpf,
                   p.Pac_RG AS rg,
                   p.Pac_EMail AS email,
                   p.Pac_Telefone1 AS phone,
                   p.Pac_Sexo AS gender,
                   
                   -- Endereço
                   p.Pac_Endereco AS street,
                   p.Pac_Numero AS number,
                   p.Pac_Complemento AS complement,
                   p.Pac_Bairro AS neighborhood,
                   p.Pac_CEP AS cep,
                   p.Pac_Cidade AS city,
                   p.Pac_Estado AS state,
                   
                   -- Campos que precisam de JOIN para pegar a descrição
                   c.Cor_Descricao AS skinColor,
                   ec.Civ_Descricao AS maritalStatus, -- CORRIGIDO
                   pr.Pro_Descricao AS profession,
                   cv.Con_Descricao AS insurance
                   
               FROM 
                   Pacientes p
                   LEFT JOIN CoresPele c ON p.Pac_Cod_Cor = c.Cor_Codigo
                   LEFT JOIN Est_Civis ec ON p.Pac_Cod_EstCivil = ec.Civ_Codigo -- CORRIGIDO
                   LEFT JOIN Profissoes pr ON p.Pac_Cod_Profissao = pr.Pro_Codigo
                   LEFT JOIN Convenios cv ON p.Pac_Cod_Convenio = cv.Con_Codigo
               WHERE 
                   p.Pac_Codigo = ${codigoPaciente}
           `;
        
        console.log("Resultado da busca:", result.recordset);

        if (result.recordset.length > 0) {
             const flatPatient = result.recordset[0];

             // O JavaScript espera um objeto "address" aninhado. Vamos criá-lo.
             const patient = {
                 patientCode: flatPatient.patientCode,
                 fullName: flatPatient.fullName,
                 dob: flatPatient.dob,
                 cpf: flatPatient.cpf,
                 rg: flatPatient.rg,
                 email: flatPatient.email,
                 phone: flatPatient.phone,
                 gender: flatPatient.gender === 'F' ? 'Feminino' : flatPatient.gender === 'M' ? 'Masculino' : 'Outro',
                 skinColor: flatPatient.skinColor,
                 maritalStatus: flatPatient.maritalStatus,
                 profession: flatPatient.profession,
                 insurance: flatPatient.insurance,
                 address: {
                     street: flatPatient.street,
                     number: flatPatient.number,
                     complement: flatPatient.complement,
                     neighborhood: flatPatient.neighborhood,
                     cep: flatPatient.cep,
                     city: flatPatient.city,
                     state: flatPatient.state
                 },
                 // Campos que o JS espera mas não temos na query (ainda)
                 socialName: '', 
                 insurancePlan: '', 
                 insuranceId: '', 
                 insuranceValidity: '', 
                 photo: null 
             };

            res.json(patient);
        } else {
            res.status(404).json({ error: 'Paciente não encontrado.' });
        }

    } catch (err) {
        console.error('ERRO NO BANCO DE DADOS:', err);
        res.status(500).json({ error: 'Erro interno ao consultar o banco de dados.' });
    } finally {
        sql.close();
    }
});

app.listen(port, () => {
    console.log(`API da AlfaClinic rodando em http://localhost:${port}`);
    console.log('Aguardando requisições do seu aplicativo... (VERSÃO ATUALIZADA)');
});