const {
  SlashCommandBuilder,
  PermissionFlagsBits,
} = require("discord.js");

const {
  buildVerificationPanel,
  resolveVerifyRole,
} = require("../../utils/verificationPanel");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("verify")
    .setDescription("Send the Vorvyn verification panel")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const role = await resolveVerifyRole(interaction.guild);
    const panel = buildVerificationPanel(
      interaction.guild.id,
      role ? role.toString() : "@aqua"
    );

    await interaction.channel.send(panel);

    await interaction.editReply({
      content: "🌊 Verification panel sent.",
    });
  },
};
