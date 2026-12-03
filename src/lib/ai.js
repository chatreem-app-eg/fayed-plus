// ai — offline listing copywriter.
// The original app called a hosted AI to draft the listing description and
// suggest a price. This standalone build replaces that with a local, instant
// generator that composes clean Arabic/English copy from the form fields, so
// the "write with AI" button keeps working with no external service.
// It never suggests a price (suggestedPrice: null).

function field(prompt, name) {
  const m = prompt.match(new RegExp(name + ': "([^"]*)"'))
  return m ? m[1].trim() : ''
}

export const ai = {
  async run(prompt, options = {}) {
    if (!options.json) return { text: '' }

    const title = field(prompt, 'Product name')
    const category = field(prompt, 'Category')
    const quantity = field(prompt, 'Quantity')
    const expiry = field(prompt, 'Expiry date')
    const arabic = /Arabic/.test(prompt)

    let description
    if (arabic) {
      const parts = []
      parts.push(
        `${title} متوفر الآن ضمن عروض الفائض والتصفيات${category && category !== 'general' ? ` في قسم ${category}` : ''}.`
      )
      parts.push(
        'المنتج من مخزون فائض/تصفية (Surplus) بحالة جيدة وصالح للاستخدام، وقد تكون العبوة غير مثالية أو توجد آثار تخزين بسيطة لا تؤثر على الجودة.'
      )
      if (quantity && quantity !== 'not specified') parts.push(`الكمية المتاحة: ${quantity}.`)
      if (expiry && expiry !== 'not specified') parts.push(`تاريخ الانتهاء: ${expiry} — يُرجى مراعاته قبل الشراء.`)
      parts.push(
        'فرصة حقيقية لشراء منتج مضمون بسعر عادل أقل من السوق، مع سهولة التواصل والاستلام من أقرب مكان إليك.'
      )
      parts.push('الكمية محدودة — تواصل الآن لإتمام الصفقة قبل نفاد العرض.')
      description = parts.join(' ')
    } else {
      const parts = []
      parts.push(
        `${title} is now available in our surplus and clearance offers${category && category !== 'general' ? ` under ${category}` : ''}.`
      )
      parts.push(
        'This item comes from surplus/clearance stock in good, usable condition; the packaging may not be perfect or may show minor storage marks that do not affect quality.'
      )
      if (quantity && quantity !== 'not specified') parts.push(`Available quantity: ${quantity}.`)
      if (expiry && expiry !== 'not specified') parts.push(`Expiry date: ${expiry} — please consider it before buying.`)
      parts.push(
        'A real chance to get a reliable product at a fair, below-market price, with easy contact and pickup from the nearest spot to you.'
      )
      parts.push('Quantity is limited — get in touch now to close the deal before it is gone.')
      description = parts.join(' ')
    }

    return { json: { description, suggestedPrice: null } }
  },
}
