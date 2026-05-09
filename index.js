const {
  Client,
  Events,
  GatewayIntentBits,
  ChannelType,
  Collection,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionsBitField,
  EmbedBuilder,
  ActivityType
} = require("discord.js");

const fs = require("node:fs");
const path = require("node:path");

require("dotenv").config();
const { TOKEN } = process.env;

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.commands = new Collection();

const commandsPath = path.join(__dirname, "commands");
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith(".js"));

for (const file of commandFiles) {
  const command = require(`./commands/${file}`);
  client.commands.set(command.data.name, command);
}

const statusList = [
  { name: "🎫 Sistema de Tickets Automático", type: ActivityType.Watching },
  { name: "🚀 Clique para abrir ticket", type: ActivityType.Playing },
  { name: "💬 Atendimento rápido Automático", type: ActivityType.Listening }
];

function iniciarStatus() {
  let i = 0;

  setInterval(() => {
    client.user.setActivity(statusList[i]);
    i = (i + 1) % statusList.length;
  }, 10000);
}

client.once(Events.ClientReady, c => {
  console.log(`Bot online 🚀 ${c.user.tag}`);
  iniciarStatus();
});

client.on(Events.InteractionCreate, async interaction => {
  if (interaction.isChatInputCommand()) {
    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
      await command.execute(interaction);
    } catch (err) {
      console.error(err);
      await interaction.reply({
        content: "<:19463croix:1502463699531731024> Erro ao executar comando.",
        ephemeral: true
      });
    }

    return;
  }

  if (interaction.isModalSubmit()) {
    if (interaction.customId === "resultado_id") {
      const resposta = interaction.fields.getTextInputValue("color");

      await interaction.reply({
        content: `<:78852developer:1500144653150716075> Resultado recebido: **${resposta}**`,
        ephemeral: false
      });
    }

    return;
  }

  if (!interaction.isButton()) return;

  if (interaction.customId === "fechar_ticket") {
    await interaction.reply({
      content: "<:11448deny:1500144588474814584> Fechando ticket...",
      ephemeral: true
    });

    setTimeout(() => {
      interaction.channel.delete().catch(() => {});
    }, 3000);

    return;
  }

  const member = interaction.member;
  const cargo = member.roles.highest;

  if (interaction.customId === "assumir_id") {
    await interaction.reply({
      content: `Ticket assumido por ${interaction.user}\nCargo: <@&${cargo.id}>`
    });

    return;
  }
  
  const idsValidos = [
    "parceria_id",
    "duvida_id",
    "criador_id",
    "report_id",
    "recrutamento_id_mush",
    "recrutamento_id_kaizen"
  ];

  if (!idsValidos.includes(interaction.customId)) return;

  try {
    await interaction.deferReply({ ephemeral: true });

    let tipo = interaction.customId.replace("_id", "");

    const canal = await interaction.guild.channels.create({
      name: `ticket-${tipo}-${interaction.user.username}`,
      type: ChannelType.GuildText,
      permissionOverwrites: [
        {
          id: interaction.guild.id,
          deny: [PermissionsBitField.Flags.ViewChannel]
        },
        {
          id: interaction.user.id,
          allow: [
            PermissionsBitField.Flags.ViewChannel,
            PermissionsBitField.Flags.SendMessages,
            PermissionsBitField.Flags.ReadMessageHistory
          ]
        },
        {
          id: "1499815113086206112",
          allow: [
            PermissionsBitField.Flags.ViewChannel,
            PermissionsBitField.Flags.SendMessages,
            PermissionsBitField.Flags.ReadMessageHistory
          ]
        }
      ]
    });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("fechar_ticket")
        .setLabel("Fechar Ticket")
        .setStyle(ButtonStyle.Secondary)
        .setEmoji("<:80091fermer:1500144654786760745>"),

      new ButtonBuilder()
        .setCustomId("assumir_id")
        .setLabel("Assumir")
        .setEmoji("<:50269phonecontactids:1500144625564909669>")
        .setStyle(ButtonStyle.Secondary)
    );

    await canal.send({
      content: `${interaction.user} ticket criado (${tipo})`,
      components: [row]
    });

    if (
      interaction.customId === "recrutamento_id_hyris" ||
      interaction.customId === "recrutamento_id_kaizen"
    ) {
      const pergunta = new EmbedBuilder()
        .setTitle("Perguntas")
        .setDescription("1. Nick: \n 2. Level: \n 3. Tempo de jogo:")
        .setColor(0xFF0000);

      await canal.send({
        embeds: [pergunta]
      });
    }

    await interaction.editReply({
      content: `Ticket criado: ${canal}`
    });
  } catch (erro) {
    console.error(erro);

    if (interaction.deferred || interaction.replied) {
      await interaction.editReply({
        content: "<:11448deny:1500144588474814584> Erro ao criar o ticket."
      });
    } else {
      await interaction.reply({
        content: "<:11448deny:1500144588474814584> Erro ao criar o ticket.",
        ephemeral: true
      });
    }
  }
});

client.login(TOKEN);
