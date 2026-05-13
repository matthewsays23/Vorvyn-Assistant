const {
  SlashCommandBuilder,
  EmbedBuilder,
} = require("discord.js");

const { getInviteLeaderboard } = require("../../utils/inviteTracker");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("inviteleaderboard")
    .setDescription("Show the top Vorvyn inviters"),

  async execute(interaction) {
    await interaction.deferReply();

    const entries = await getInviteLeaderboard(
      interaction.client,
      interaction.guild.id,
      10
    );

    const description = entries.length
      ? entries
          .map((entry, index) => {
            const rank = index + 1;
            const total = entry.total || 0;
            const leaves = entry.leaves || 0;

            return `**${rank}.** <@${entry.userId}> — **${total}** invites (${leaves} left)`;
          })
          .join("\n")
      : "No invites have been tracked yet.";

    const embed = new EmbedBuilder()
      .setColor("#302c34")
      .setTitle("<:vorvyntypo:1492367065040945284> Invite Leaderboard")
      .setDescription(description)
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
  },
};
