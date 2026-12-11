Make [FILE OR AREA] type-safe.

Remove `any`, unsafe casts and non-null assertions; use precise types, `unknown` plus narrowing, and discriminated unions where states differ. Validate external data (API responses, env, storage) at the boundary with a schema. Do not change runtime behavior. Run the typechecker and tests, and list every place where a type now catches a real bug.
