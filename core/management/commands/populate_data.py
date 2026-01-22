from django.core.management.base import BaseCommand
from django.utils import timezone
from decimal import Decimal
import random
from faker import Faker
from datetime import datetime, timedelta

from inventory.models import Product, Inventory, Transaction
from pricing.models import PricingLog
from forecasting.models import Customer, DemandHistory, DemandForecast, ForecastConfig, InventoryPolicy
from market.models import MarketData


class Command(BaseCommand):
    help = '生成符合实际的仓库管理测试数据'

    def handle(self, *args, **options):
        fake = Faker('zh_CN')
        
        # 真实的产品数据 - 分类和具体产品
        product_data = {
            '电子产品': [
                ('iPhone 15 Pro 256GB', 7999, 6500),
                ('iPhone 15 128GB', 5999, 4800),
                ('MacBook Air M2 256GB', 8999, 7200),
                ('MacBook Pro 14寸 M3', 14999, 12000),
                ('iPad Pro 11寸 256GB', 6999, 5600),
                ('iPad Air 64GB', 4499, 3600),
                ('AirPods Pro 2代', 1899, 1500),
                ('Apple Watch Series 9', 2999, 2400),
                ('华为Mate 60 Pro', 6999, 5600),
                ('华为MatePad Pro', 4999, 4000),
                ('小米14 Ultra', 5999, 4800),
                ('小米平板6 Pro', 2999, 2400),
                ('索尼WH-1000XM5耳机', 2499, 2000),
                ('戴尔XPS 15笔记本', 12999, 10400),
                ('联想ThinkPad X1 Carbon', 11999, 9600),
                ('三星Galaxy S24 Ultra', 9999, 8000),
                ('OPPO Find X7 Ultra', 5999, 4800),
                ('vivo X100 Pro', 4999, 4000),
                ('华硕ROG游戏本', 9999, 8000),
                ('罗技MX Master 3S鼠标', 799, 640),
            ],
            '家居用品': [
                ('戴森V15吸尘器', 4990, 3990),
                ('戴森HD15吹风机', 3199, 2560),
                ('美的空调挂机1.5匹', 3299, 2640),
                ('格力空调柜机3匹', 8999, 7200),
                ('海尔冰箱双开门', 4999, 4000),
                ('西门子洗碗机', 5999, 4800),
                ('博世洗衣机10kg', 4599, 3680),
                ('飞利浦空气炸锅', 899, 720),
                ('九阳破壁机', 599, 480),
                ('苏泊尔电饭煲', 399, 320),
                ('小熊养生壶', 199, 160),
                ('科沃斯扫地机器人', 2999, 2400),
                ('石头扫拖一体机', 3999, 3200),
                ('米家净水器', 1999, 1600),
                ('飞利浦台灯', 299, 240),
            ],
            '食品饮料': [
                ('茅台飞天53度500ml', 2999, 2400),
                ('五粮液52度500ml', 1299, 1040),
                ('拉菲红酒750ml', 1599, 1280),
                ('青岛啤酒500ml*24', 89, 72),
                ('可口可乐330ml*24', 59, 48),
                ('农夫山泉550ml*24', 35, 28),
                ('蒙牛纯牛奶250ml*24', 69, 55),
                ('伊利安慕希酸奶', 79, 63),
                ('三只松鼠坚果大礼包', 168, 134),
                ('良品铺子零食礼盒', 128, 102),
                ('德芙巧克力礼盒', 99, 79),
                ('旺旺大礼包', 59, 47),
                ('百草味肉脯礼盒', 89, 71),
                ('费列罗巧克力24粒', 119, 95),
                ('星巴克咖啡豆250g', 128, 102),
            ],
            '服装鞋帽': [
                ('Nike Air Max 90', 899, 720),
                ('Adidas Ultraboost', 1299, 1040),
                ('优衣库羽绒服', 599, 480),
                ('李维斯牛仔裤', 599, 480),
                ('The North Face冲锋衣', 1999, 1600),
                ('Columbia户外夹克', 899, 720),
                ('安踏运动鞋', 399, 320),
                ('特步跑步鞋', 299, 240),
                ('波司登羽绒服', 1299, 1040),
                ('海澜之家衬衫', 199, 160),
                ('森马卫衣', 159, 127),
                ('太平鸟女装连衣裙', 499, 400),
                ('ONLY女装外套', 699, 560),
                ('Jack Jones休闲裤', 399, 320),
                ('Skechers休闲鞋', 599, 480),
            ],
            '图书文具': [
                ('《三体》全集', 168, 134),
                ('《活着》余华', 45, 36),
                ('《人类简史》', 68, 54),
                ('《原则》达利欧', 98, 78),
                ('《经济学原理》曼昆', 128, 102),
                ('晨光中性笔12支装', 15, 12),
                ('得力订书机', 25, 20),
                ('百乐钢笔', 99, 79),
                ('国誉笔记本A5', 35, 28),
                ('3M便利贴', 19, 15),
                ('樱花固体胶', 12, 10),
                ('辉柏嘉彩色铅笔48色', 89, 71),
                ('马可素描铅笔套装', 49, 39),
                ('斑马荧光笔5色', 25, 20),
                ('kinbor手账本', 68, 54),
            ],
            '运动器材': [
                ('Keep智能跑步机', 2999, 2400),
                ('野小兽划船机', 3999, 3200),
                ('斯伯丁篮球', 299, 240),
                ('威尔胜网球拍', 599, 480),
                ('李宁羽毛球拍', 399, 320),
                ('迪卡侬瑜伽垫', 99, 79),
                ('哑铃套装20kg', 299, 240),
                ('泡沫轴按摩器', 79, 63),
                ('弹力带套装', 49, 39),
                ('跳绳专业竞速', 39, 31),
                ('护膝运动护具', 89, 71),
                ('运动水壶750ml', 59, 47),
                ('运动手套', 49, 39),
                ('瑜伽球65cm', 69, 55),
                ('健腹轮', 59, 47),
            ],
            '美妆个护': [
                ('SK-II神仙水230ml', 1590, 1272),
                ('兰蔻小黑瓶精华', 1080, 864),
                ('雅诗兰黛小棕瓶', 980, 784),
                ('资生堂红腰子精华', 850, 680),
                ('欧莱雅玻色因精华', 390, 312),
                ('MAC口红经典色', 230, 184),
                ('阿玛尼红管唇釉', 320, 256),
                ('YSL黑管唇膏', 350, 280),
                ('珀莱雅双抗精华', 259, 207),
                ('薇诺娜特护霜', 268, 214),
                ('理肤泉B5面膜', 198, 158),
                ('科颜氏高保湿面霜', 310, 248),
                ('悦诗风吟绿茶套装', 299, 239),
                ('芙丽芳丝洗面奶', 150, 120),
                ('多芬沐浴露1L', 49, 39),
            ],
            '母婴用品': [
                ('帮宝适纸尿裤L号', 199, 159),
                ('花王纸尿裤M号', 169, 135),
                ('美素佳儿奶粉3段', 298, 238),
                ('爱他美奶粉2段', 328, 262),
                ('飞鹤星飞帆奶粉', 268, 214),
                ('贝亲奶瓶240ml', 89, 71),
                ('好孩子婴儿推车', 999, 799),
                ('babycare湿巾80抽', 29, 23),
                ('可优比婴儿床', 1299, 1039),
                ('子初婴儿洗衣液', 49, 39),
                ('戴可思面霜', 128, 102),
                ('小皮果泥辅食', 19, 15),
                ('英氏米粉', 68, 54),
                ('费雪安抚玩具', 129, 103),
                ('乐高得宝积木', 299, 239),
            ],
        }
        
        # 仓库位置列表 - 更真实的仓位编码
        locations = [
            'A-01-01', 'A-01-02', 'A-01-03', 'A-02-01', 'A-02-02', 
            'B-01-01', 'B-01-02', 'B-02-01', 'B-02-02', 'B-03-01',
            'C-01-01', 'C-01-02', 'C-02-01', 'C-02-02', 'C-03-01',
            'D-01-01', 'D-01-02', 'D-02-01', 'D-02-02', 'D-03-01',
        ]
        
        # 清空现有数据
        self.stdout.write('清理现有数据...')
        InventoryPolicy.objects.all().delete()
        DemandForecast.objects.all().delete()
        DemandHistory.objects.all().delete()
        Customer.objects.all().delete()
        ForecastConfig.objects.all().delete()
        MarketData.objects.all().delete()
        Transaction.objects.all().delete()
        PricingLog.objects.all().delete()
        Inventory.objects.all().delete()
        Product.objects.all().delete()
        
        # 创建产品
        self.stdout.write('创建真实产品数据...')
        products = []
        sku_counter = 1
        for category, items in product_data.items():
            for name, price, cost in items:
                product = Product.objects.create(
                    sku=f'SKU{str(sku_counter).zfill(6)}',
                    name=name,
                    category=category,
                    cost_price=Decimal(str(cost)),
                    current_selling_price=Decimal(str(price))
                )
                products.append(product)
                sku_counter += 1
        self.stdout.write(f'  完成创建 {len(products)} 个产品')
        
        # 创建库存记录 - 每个产品在1-3个仓位
        self.stdout.write('\n创建库存记录...')
        inventory_count = 0
        for product in products:
            num_locations = random.randint(1, 3)
            selected_locations = random.sample(locations, num_locations)
            
            for loc in selected_locations:
                # 根据产品价格设置合理的库存量
                if product.current_selling_price > 5000:
                    qty = random.randint(5, 30)  # 高价值产品库存少
                    safety = random.randint(3, 10)
                    max_cap = random.randint(50, 100)
                elif product.current_selling_price > 1000:
                    qty = random.randint(20, 100)
                    safety = random.randint(10, 30)
                    max_cap = random.randint(150, 300)
                elif product.current_selling_price > 100:
                    qty = random.randint(50, 300)
                    safety = random.randint(20, 50)
                    max_cap = random.randint(400, 800)
                else:
                    qty = random.randint(100, 500)
                    safety = random.randint(30, 100)
                    max_cap = random.randint(500, 1500)
                
                # 10%的产品设为低库存
                if random.random() < 0.1:
                    qty = random.randint(1, safety - 1)
                
                Inventory.objects.create(
                    product=product,
                    quantity=qty,
                    location=loc,
                    min_safety_stock=safety,
                    max_capacity=max_cap
                )
                inventory_count += 1
        self.stdout.write(f'  完成创建 {inventory_count} 条库存记录')
        
        # 创建交易记录 - 每个产品有多条记录
        self.stdout.write('\n创建交易记录...')
        transaction_count = 0
        for product in products:
            # 根据产品类型生成合理的交易量
            num_transactions = random.randint(5, 20)
            for _ in range(num_transactions):
                kind = random.choice([Transaction.KIND_IN, Transaction.KIND_OUT])
                # 入库数量通常较大，出库较小
                if kind == Transaction.KIND_IN:
                    qty = random.randint(20, 200)
                else:
                    qty = random.randint(1, 50)
                
                Transaction.objects.create(
                    product=product,
                    quantity=qty,
                    kind=kind,
                    created_at=timezone.now() - timedelta(days=random.randint(0, 180))
                )
                transaction_count += 1
        self.stdout.write(f'  完成创建 {transaction_count} 条交易记录')
        
        # 创建价格日志
        self.stdout.write('\n创建价格日志...')
        reasons = ['市场调研', '成本变动', '促销活动', '竞争对手价格调整', '季节性调价', 'AI智能定价', '双11活动', '618活动']
        price_log_count = 0
        for product in products:
            # 每个产品生成2-5条价格变更记录
            num_logs = random.randint(2, 5)
            for _ in range(num_logs):
                old_price = product.cost_price * Decimal(str(random.uniform(1.2, 2.0)))
                new_price = product.current_selling_price
                
                PricingLog.objects.create(
                    product=product,
                    old_price=old_price,
                    new_price=new_price,
                    reason=random.choice(reasons),
                    created_at=timezone.now() - timedelta(days=random.randint(0, 120))
                )
                price_log_count += 1
        self.stdout.write(f'  完成创建 {price_log_count} 条价格日志')
        
        # 创建客户数据 - 100个
        self.stdout.write('\n创建客户数据 (100条)...')
        customers = []
        customer_types = [Customer.TYPE_RETAIL, Customer.TYPE_WHOLESALE, Customer.TYPE_DISTRIBUTOR, Customer.TYPE_ENTERPRISE]
        regions = ['华北', '华东', '华南', '华中', '西南', '西北', '东北']
        
        for i in range(100):
            customer = Customer.objects.create(
                customer_code=f'CUS{str(i+1).zfill(5)}',
                name=fake.company(),
                customer_type=random.choice(customer_types),
                contact_person=fake.name(),
                contact_phone=fake.phone_number(),
                contact_email=fake.email(),
                address=fake.address(),
                region=random.choice(regions),
                credit_level=random.randint(1, 5),
                payment_terms=random.choice([15, 30, 45, 60, 90]),
                is_active=True
            )
            customers.append(customer)
        self.stdout.write(f'  完成创建 {len(customers)} 个客户')
        
        # 创建预测配置
        self.stdout.write('\n创建预测配置...')
        config = ForecastConfig.objects.create(
            name='默认配置',
            description='系统默认预测配置',
            service_level=Decimal('0.95'),
            lead_time_days=7,
            review_period_days=30,
            is_default=True,
            is_active=True
        )
        self.stdout.write(f'  创建配置: {config.name}')
        
        # 创建需求历史数据
        self.stdout.write('\n创建需求历史数据...')
        base_date = datetime.now().date()
        demand_count = 0
        for product in products:
            num_records = random.randint(10, 30)
            for _ in range(num_records):
                customer = random.choice(customers) if random.random() > 0.3 else None
                date = base_date - timedelta(days=random.randint(1, 365))
                
                # 根据产品价格设置合理需求量
                if product.current_selling_price > 5000:
                    actual_qty = Decimal(str(random.randint(5, 50)))
                elif product.current_selling_price > 1000:
                    actual_qty = Decimal(str(random.randint(20, 150)))
                else:
                    actual_qty = Decimal(str(random.randint(50, 500)))
                
                forecast_qty = actual_qty * Decimal(str(random.uniform(0.8, 1.2)))
                
                DemandHistory.objects.create(
                    product=product,
                    customer=customer,
                    date=date,
                    year=date.year,
                    month=date.month,
                    week=date.isocalendar()[1],
                    actual_qty=actual_qty,
                    forecast_qty=forecast_qty,
                    unit_price=product.current_selling_price,
                    category=product.category
                )
                demand_count += 1
        self.stdout.write(f'  完成创建 {demand_count} 条需求历史')
        
        # 创建需求预测
        self.stdout.write('\n创建需求预测...')
        forecast_count = 0
        for product in products:
            num_forecasts = random.randint(5, 10)
            for _ in range(num_forecasts):
                customer = random.choice(customers) if random.random() > 0.5 else None
                
                target_date = base_date + timedelta(days=random.randint(30, 180))
                if product.current_selling_price > 5000:
                    user_forecast = Decimal(str(random.randint(10, 80)))
                elif product.current_selling_price > 1000:
                    user_forecast = Decimal(str(random.randint(30, 200)))
                else:
                    user_forecast = Decimal(str(random.randint(100, 800)))
                
                predicted = user_forecast * Decimal(str(random.uniform(0.9, 1.1)))
                
                DemandForecast.objects.create(
                    product=product,
                    customer=customer,
                    forecast_date=base_date,
                    target_month=target_date.month,
                    target_year=target_date.year,
                    user_forecast=user_forecast,
                    predicted_actual=predicted,
                    confidence_lower=predicted * Decimal('0.85'),
                    confidence_upper=predicted * Decimal('1.15'),
                    bias_rate=Decimal(str(random.uniform(-0.1, 0.1))),
                    mape=Decimal(str(random.uniform(5, 25))),
                    mae=Decimal(str(random.uniform(10, 100))),
                    historical_records=random.randint(10, 50),
                    seasonal_factor=Decimal(str(random.uniform(0.8, 1.2))),
                    reliability=random.choice([DemandForecast.RELIABILITY_HIGH, DemandForecast.RELIABILITY_MEDIUM, DemandForecast.RELIABILITY_LOW]),
                    created_by=None
                )
                forecast_count += 1
        self.stdout.write(f'  完成创建 {forecast_count} 条需求预测')
        
        # 创建库存策略
        self.stdout.write('\n创建库存策略...')
        policy_count = 0
        for product in products:
            num_policies = random.randint(3, 8)
            for _ in range(num_policies):
                customer = random.choice(customers) if random.random() > 0.6 else None
                
                if product.current_selling_price > 5000:
                    daily_demand = Decimal(str(random.uniform(2, 15)))
                elif product.current_selling_price > 1000:
                    daily_demand = Decimal(str(random.uniform(10, 50)))
                else:
                    daily_demand = Decimal(str(random.uniform(30, 150)))
                
                daily_std = daily_demand * Decimal(str(random.uniform(0.1, 0.3)))
                z_score = Decimal('1.65')  # 95% service level
                lead_time = random.choice([5, 7, 10, 14])
                
                safety_stock = z_score * daily_std * Decimal(str(lead_time ** 0.5))
                lead_time_demand = daily_demand * Decimal(str(lead_time))
                reorder_point = lead_time_demand + safety_stock
                target_stock = reorder_point + daily_demand * Decimal('7')
                
                InventoryPolicy.objects.create(
                    product=product,
                    customer=customer,
                    config=config,
                    safety_stock=safety_stock,
                    reorder_point=reorder_point,
                    target_stock_level=target_stock,
                    lead_time_demand=lead_time_demand,
                    z_score=z_score,
                    daily_demand=daily_demand,
                    daily_std_dev=daily_std,
                    service_level=Decimal('0.95'),
                    lead_time_days=lead_time,
                    calculated_by=None
                )
                policy_count += 1
        self.stdout.write(f'  完成创建 {policy_count} 条库存策略')
        
        # 创建市场数据
        self.stdout.write('\n创建市场数据...')
        market_count = 0
        for product in products:
            num_records = random.randint(5, 15)
            for _ in range(num_records):
                recorded_time = timezone.now() - timedelta(days=random.randint(0, 120))
                
                MarketData.objects.create(
                    product=product,
                    market_price=product.current_selling_price * Decimal(str(random.uniform(0.9, 1.1))),
                    demand_index=random.randint(50, 150),
                    competitor_price=product.current_selling_price * Decimal(str(random.uniform(0.85, 1.15))),
                    recorded_at=recorded_time
                )
                market_count += 1
        self.stdout.write(f'  完成创建 {market_count} 条市场数据')
        
        self.stdout.write(self.style.SUCCESS(f'\n✅ 成功创建测试数据！'))
        self.stdout.write(self.style.SUCCESS(f'   产品: {Product.objects.count()}条'))
        self.stdout.write(self.style.SUCCESS(f'   库存: {Inventory.objects.count()}条'))
        self.stdout.write(self.style.SUCCESS(f'   交易: {Transaction.objects.count()}条'))
        self.stdout.write(self.style.SUCCESS(f'   价格日志: {PricingLog.objects.count()}条'))
        self.stdout.write(self.style.SUCCESS(f'   客户: {Customer.objects.count()}条'))
        self.stdout.write(self.style.SUCCESS(f'   需求历史: {DemandHistory.objects.count()}条'))
        self.stdout.write(self.style.SUCCESS(f'   需求预测: {DemandForecast.objects.count()}条'))
        self.stdout.write(self.style.SUCCESS(f'   库存策略: {InventoryPolicy.objects.count()}条'))
        self.stdout.write(self.style.SUCCESS(f'   市场数据: {MarketData.objects.count()}条'))
        total = (Product.objects.count() + Inventory.objects.count() + Transaction.objects.count() + 
                PricingLog.objects.count() + Customer.objects.count() + DemandHistory.objects.count() + 
                DemandForecast.objects.count() + InventoryPolicy.objects.count() + MarketData.objects.count())
        self.stdout.write(self.style.SUCCESS(f'   总计: {total}条'))
