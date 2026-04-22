const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tickets")
    .setDescription("Send the Vorvyn support panel")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor("#2f3136")
      .setTitle("<:vorvyntypo:1492367065040945284> Order Panel")
      .setImage('https://cdn.discordapp.com/attachments/1485436066419970068/1492321274381471876/vorvynbanner7_1.png?ex=69ea113d&is=69e8bfbd&hm=69ab302f07753bd603575e8bba627e42e5947fc8163c0281c43047381eb243c2')
      .setDescription(
        "Ready to place an order? Press the button below to open a private order ticket. Our team will assist you shortly with care and attention.\n\n" +
        "-# Please use the ticket system before directly messaging a member of the **staff team**. Thank you for your patience and respect."
      );

    const button = new ButtonBuilder()
      .setCustomId("vorvyn_order_ticket")
      .setLabel("Order Here")
      .setEmoji("🌊")
      .setStyle(ButtonStyle.Primary);

    const row = new ActionRowBuilder().addComponents(button);

    await interaction.channel.send({
      embeds: [embed],
      components: [row],
    });

    await interaction.reply({
      content: "🌊 Ticket panel sent.",
      ephemeral: true,
    });
  },
};
