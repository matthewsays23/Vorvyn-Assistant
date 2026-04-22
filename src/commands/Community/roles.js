const {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
 PermissionFlagsBits,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("rolespanel")
    .setDescription("Send the Vorvyn roles panel")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setTitle("<:vorvyntypo:1492367065040945284> Choose your notification preferences!")
      .setColor("#2f3136")
      .setImage("https://discord-webhook.com/uploads/82ef0c1ea421da130f81e9d24b802955.png")
      .setDescription(
        [
          "Looking to update your notification preferences? Use the buttons below to select which updates you’d like to receive within the server. If you’d like to remove a notification role, simply press the removal button below to stop receiving that specific ping.",
          "",
          "-# If you have any questions or require assistance, please contact a **staff member**."
        ].join("\n")
      );

 const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("notification_roles")
        .setLabel("Notification Roles")
        .setStyle(ButtonStyle.Secondary)
        .setEmoji("🌊"),

      new ButtonBuilder()
        .setCustomId("pronoun_roles")
        .setLabel("Pronoun Roles")
        .setStyle(ButtonStyle.Secondary)
        .setEmoji("🐬")
    );

    await interaction.deferReply({ ephemeral: true });

    await interaction.channel.send({
      embeds: [embed],
      components: [row],
    });

    await interaction.editReply({
      content: "🌊 Role panel sent.",
    });
  },
};
