export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      name,
      phone,
      age,
      gender,
      primary_problem,
      diagnosis,
      answers
    } = req.body;

    if (!phone) {
      return res.status(400).json({ error: "Phone is required" });
    }

    const SHOP = "shrdindia.myshopify.com";
    const TOKEN = process.env.SHOPIFY_ADMIN_TOKEN;

    const headers = {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": TOKEN
    };

    // Find customer by phone
    const searchRes = await fetch(
      `https://${SHOP}/admin/api/2026-01/customers/search.json?query=phone:${phone}`,
      { headers }
    );
    const searchData = await searchRes.json();

    let customerId;

    if (searchData.customers && searchData.customers.length > 0) {
      customerId = searchData.customers[0].id;
    } else {
      const createRes = await fetch(
        `https://${SHOP}/admin/api/2026-01/customers.json`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            customer: {
              first_name: name || "Quiz User",
              phone,
              phone_verified: true
            }
          })
        }
      );
      const createData = await createRes.json();
      customerId = createData.customer.id;
    }

    const metafields = [
      {
        namespace: "quiz",
        key: "primary_problem",
        type: "single_line_text_field",
        value: primary_problem
      },
      {
        namespace: "quiz",
        key: "diagnosis",
        type: "single_line_text_field",
        value: diagnosis
      },
      {
        namespace: "quiz",
        key: "answers",
        type: "json",
        value: JSON.stringify(answers)
      },
      {
        namespace: "quiz",
        key: "demographics",
        type: "json",
        value: JSON.stringify({ age, gender })
      },
      {
        namespace: "quiz",
        key: "submitted_at",
        type: "date_time",
        value: new Date().toISOString()
      }
    ];

    for (const field of metafields) {
      await fetch(
        `https://${SHOP}/admin/api/2026-01/customers/${customerId}/metafields.json`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({ metafield: field })
        }
      );
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
}
