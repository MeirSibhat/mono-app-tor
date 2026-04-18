db.dropDatabase()

// Users
const roles = ["admin","user","premium"];
const users = [];
for(let i=1;i<=50;i++){
    users.push({username:`user${i}`,email:`user${i}@example.com`,password:`hashed_password_${i}`,role:roles[Math.floor(Math.random()*roles.length)]});
}
db.users.insertMany(users);

// Products
const categories = ["Fish","Meat","Grains","Dairy","Vegetables","Fruits"];
const products = [];
for(let i=1;i<=50;i++){
    products.push({name:`Product${i}`,category:categories[Math.floor(Math.random()*categories.length)],price:parseFloat((Math.random()*50+5).toFixed(2)),stock:Math.floor(Math.random()*200+10)});
}
db.products.insertMany(products);

// Orders
const orders=[];
for(let i=1;i<=100;i++){
    const user=users[Math.floor(Math.random()*users.length)].username;
    const product=products[Math.floor(Math.random()*products.length)].name;
    const quantity=Math.floor(Math.random()*5+1);
    const date=new Date(Date.now()-Math.floor(Math.random()*10000000000));
    orders.push({user,product,quantity,date});
}
db.orders.insertMany(orders);

// Check
print("Created users:",db.users.countDocuments())
print("Created products:",db.products.countDocuments())
print("Created orders:",db.orders.countDocuments())
