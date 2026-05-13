const {
  SlashCommandBuilder,
  EmbedBuilder,
} = require("discord.js");

const { getInviteStats } = require("../../utils/inviteTracker");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("invites")
    .setDescription("Check your invites or another user's invites")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("User to check")
        .setRequired(false)
    ),

  async execute(interaction) {
    const user = interaction.options.getUser("user") || interaction.user;
    const stats = await getInviteStats(
      interaction.client,
      interaction.guild.id,
      user.id
    );

    const total = stats?.total || 0;
    const regular = stats?.regular || 0;
    const bonus = stats?.bonus || 0;
    const leaves = stats?.leaves || 0;

    const embed = new EmbedBuilder()
      .setColor("#302c34")
      .setTitle("<:vorvyntypo:1492367065040945284> Invite Stats")
      .setDescription(`${user} has invited **${total}** member${total === 1 ? "" : "s"} to Vorvyn.`)
      .addFields(
        { name: "Total", value: `${total}`, inline: true },
        { name: "Regular", value: `${regular}`, inline: true },
        { name: "Bonus", value: `${bonus}`, inline: true },
        { name: "Leaves", value: `${leaves}`, inline: true }
      )
      .setThumbnail(user.displayAvatarURL({ size: 128 }))
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
