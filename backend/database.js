const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const { Pool } = require('pg');

const sampleRecipes = [
  {
    name: 'Classic Chocolate Chip Cookies',
    ingredients: '2 cups all-purpose flour\n1 cup butter, softened\n3/4 cup brown sugar\n1/2 cup white sugar\n2 large eggs\n2 tsp vanilla extract\n1 tsp baking soda\n1 tsp salt\n2 cups chocolate chips',
    instructions: 'Preheat oven to 375°F. Mix butter and sugars until creamy. Beat in eggs and vanilla. Combine dry ingredients and mix into butter mixture. Stir in chocolate chips. Drop rounded tablespoons onto ungreased cookie sheets. Bake 9-11 minutes until golden brown.',
    cookTime: '25 minutes'
  },
  {
    name: 'Simple Pasta Carbonara',
    ingredients: '400g spaghetti\n200g pancetta or bacon\n4 large eggs\n100g Parmesan cheese, grated\n2 cloves garlic, minced\nSalt and black pepper\n2 tbsp olive oil',
    instructions: 'Cook pasta according to package directions. Meanwhile, cook pancetta until crispy. Whisk eggs with Parmesan, salt, and pepper. Drain pasta, reserving 1 cup pasta water. Quickly toss hot pasta with egg mixture and pancetta. Add pasta water as needed for creamy consistency.',
    cookTime: '20 minutes'
  }
];

const usePostgres = Boolean(process.env.DATABASE_URL || process.env.DB_HOST);
const db = usePostgres
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      host: process.env.DB_HOST,
      port: process.env.DB_PORT ? Number(process.env.DB_PORT) : undefined,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD
    })
  : (() => {
      const dbPath = process.env.DB_PATH || path.join(__dirname, 'recipes.db');
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
      return new sqlite3.Database(dbPath);
    })();

function sqliteRun(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(error) {
      if (error) {
        reject(error);
        return;
      }
      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

function sqliteAll(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(rows);
    });
  });
}

function sqliteGet(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (error, row) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(row);
    });
  });
}

function initializeSqlite() {
  return new Promise((resolve, reject) => {
    db.run(`
      CREATE TABLE IF NOT EXISTS recipes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        ingredients TEXT NOT NULL,
        instructions TEXT NOT NULL,
        cookTime TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, async (error) => {
      if (error) {
        reject(error);
        return;
      }

      try {
        const row = await sqliteGet('SELECT COUNT(*) as count FROM recipes');
        if (row.count === 0) {
          for (const recipe of sampleRecipes) {
            await sqliteRun(
              'INSERT INTO recipes (name, ingredients, instructions, cookTime) VALUES (?, ?, ?, ?)',
              [recipe.name, recipe.ingredients, recipe.instructions, recipe.cookTime]
            );
          }
        }
        resolve();
      } catch (initError) {
        reject(initError);
      }
    });
  });
}

async function initializePostgres() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS recipes (
      id BIGSERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      ingredients TEXT NOT NULL,
      instructions TEXT NOT NULL,
      "cookTime" TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(1414677317)');
    const { rows } = await client.query('SELECT COUNT(*)::integer AS count FROM recipes');
    if (rows[0].count === 0) {
      for (const recipe of sampleRecipes) {
        await client.query(
          'INSERT INTO recipes (name, ingredients, instructions, "cookTime") VALUES ($1, $2, $3, $4)',
          [recipe.name, recipe.ingredients, recipe.instructions, recipe.cookTime]
        );
      }
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function initialize() {
  if (usePostgres) {
    await initializePostgres();
  } else {
    await initializeSqlite();
  }
}

async function allRecipes() {
  if (usePostgres) {
    const { rows } = await db.query('SELECT * FROM recipes ORDER BY created_at DESC');
    return rows;
  }
  return sqliteAll('SELECT * FROM recipes ORDER BY created_at DESC');
}

async function recipeById(id) {
  if (!/^\d+$/.test(String(id))) {
    return undefined;
  }
  if (usePostgres) {
    const { rows } = await db.query('SELECT * FROM recipes WHERE id = $1', [id]);
    return rows[0];
  }
  return sqliteGet('SELECT * FROM recipes WHERE id = ?', [id]);
}

async function createRecipe(recipe) {
  const { name, ingredients, instructions, cookTime } = recipe;
  if (usePostgres) {
    const { rows } = await db.query(
      'INSERT INTO recipes (name, ingredients, instructions, "cookTime") VALUES ($1, $2, $3, $4) RETURNING *',
      [name, ingredients, instructions, cookTime]
    );
    return rows[0];
  }

  const result = await sqliteRun(
    'INSERT INTO recipes (name, ingredients, instructions, cookTime) VALUES (?, ?, ?, ?)',
    [name, ingredients, instructions, cookTime]
  );
  return recipeById(result.lastID);
}

async function deleteRecipe(id) {
  if (!/^\d+$/.test(String(id))) {
    return 0;
  }
  if (usePostgres) {
    const result = await db.query('DELETE FROM recipes WHERE id = $1', [id]);
    return result.rowCount;
  }
  const result = await sqliteRun('DELETE FROM recipes WHERE id = ?', [id]);
  return result.changes;
}

function close() {
  if (usePostgres) {
    return db.end();
  }
  return new Promise((resolve, reject) => {
    db.close((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

module.exports = {
  initialize,
  allRecipes,
  recipeById,
  createRecipe,
  deleteRecipe,
  close
};
