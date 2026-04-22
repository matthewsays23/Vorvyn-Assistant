const {
  SlashCommandBuilder,
  PermissionFlagsBits,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("kick")
    .setDescription("Kick a member from the server")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("Member to kick")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("Reason for the kick")
        .setRequired(false)
    ),

  async execute(interaction) {
    const target = interaction.options.getMember("user");
    const reason =
      interaction.options.getString("reason") ||
      `No reason provided. Moderator: ${interaction.user.tag}`;

    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: "🪸 Only administrators can use this command.",
        ephemeral: true,
      });
    }

    if (!target) {
      return interaction.reply({
        content: "🪸 I could not find that member in this server.",
        ephemeral: true,
      });
    }

    if (target.id === interaction.user.id) {
      return interaction.reply({
        content: "🪸 You cannot kick yourself.",
        ephemeral: true,
      });
    }

    if (!target.kickable) {
      return interaction.reply({
        content: "🪸 I cannot kick that member. Check role hierarchy and bot permissions.",
        ephemeral: true,
      });
    }

    await target.kick(reason);

    return interaction.reply({
      content: `🌊 Kicked ${target.user.tag}.`,
      ephemeral: true,
    });
  },
};
