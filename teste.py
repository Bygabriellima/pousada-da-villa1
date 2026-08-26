import mysql.connector
from mysql.connector import Error
import socket

def testar_conexao(host='localhost', database='teste', user='root', password=''):
    """
    Testa a conexão com o banco de dados MySQL local (XAMPP)
    """
    # Configurações de conexão para XAMPP
    config = {
        'host': 200.187.69.122,
        'port': 33061,
        'database': database,
        'user': user,
        'password': password,
        'connection_timeout': 5
    }
    
    connection = None
    
    try:
        print("Tentando conectar ao banco de dados...")
        print(f"Host: {config['host']}:{config['port']}")
        print(f"Database: {config['database']}")
        print(f"User: {config['user']}")
        print("-" * 50)
        
        # Criar conexão
        connection = mysql.connector.connect(**config)
        
        if connection.is_connected():
            db_info = connection.get_server_info()
            print(f"✓ Conexão bem-sucedida!")
            print(f"✓ Versão do servidor MySQL: {db_info}")
            
            # Obter informações do banco de dados
            cursor = connection.cursor()
            cursor.execute("SELECT DATABASE();")
            database_name = cursor.fetchone()
            print(f"✓ Conectado ao banco de dados: {database_name[0]}")
            
            # Listar tabelas disponíveis
            cursor.execute("SHOW TABLES;")
            tables = cursor.fetchall()
            
            if tables:
                print(f"\nTabelas disponíveis ({len(tables)}):")
                for table in tables:
                    print(f"  - {table[0]}")
            else:
                print("\nNenhuma tabela encontrada no banco de dados.")
            
            cursor.close()
            return True
            
    except Error as e:
        print(f"✗ Erro ao conectar ao MySQL: {e}")
        print("\nVERIFIQUE:")
        print("- O XAMPP está rodando?")
        print("- O MySQL está iniciado no painel do XAMPP?")
        print("- O banco de dados 'teste' existe?")
        print("- A senha do root está correta? (padrão XAMPP: sem senha)")
        return False
        
    finally:
        if connection and connection.is_connected():
            connection.close()
            print("\n" + "-" * 50)
            print("Conexão encerrada.")


def conectar_banco(database='teste', user='root', password=''):
    """
    Retorna uma conexão ativa com o banco de dados local
    """
    config = {
        'host': 'localhost',
        'port': 3306,
        'database': database,
        'user': user,
        'password': password
    }
    
    try:
        connection = mysql.connector.connect(**config)
        return connection
    except Error as e:
        print(f"Erro ao conectar: {e}")
        return None


def criar_banco_teste():
    """
    Cria o banco de dados 'teste' se não existir
    """
    try:
        # Conecta sem especificar database
        connection = mysql.connector.connect(
            host='localhost',
            user='root',
            password=''
        )
        
        cursor = connection.cursor()
        
        # Cria o banco de dados
        cursor.execute("CREATE DATABASE IF NOT EXISTS teste")
        print("✓ Banco de dados 'teste' criado/verificado com sucesso!")
        
        # Cria uma tabela de exemplo
        cursor.execute("USE teste")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS usuarios (
                id INT AUTO_INCREMENT PRIMARY KEY,
                nome VARCHAR(100),
                email VARCHAR(100),
                data_cadastro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        print("✓ Tabela 'usuarios' criada/verificada com sucesso!")
        
        cursor.close()
        connection.close()
        
    except Error as e:
        print(f"Erro ao criar banco: {e}")


# Exemplo de uso
if __name__ == "__main__":
    print("=" * 50)
    print("TESTE DE CONEXÃO MYSQL - XAMPP LOCAL")
    print("=" * 50)
    print()
    
    # Verificar se a porta MySQL está disponível
    print("1. Verificando se o MySQL está rodando...")
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(2)
        result = sock.connect_ex(('localhost', 3306))
        sock.close()
        
        if result == 0:
            print("✓ MySQL está rodando na porta 3306\n")
        else:
            print("✗ MySQL não está rodando!")
            print("Por favor, inicie o MySQL no painel do XAMPP\n")
            exit()
    except Exception as e:
        print(f"✗ Erro ao verificar: {e}\n")
    
    # Criar banco de dados se não existir
    print("2. Criando/verificando banco de dados 'teste'...")
    criar_banco_teste()
    print()
    
    # Testar conexão
    print("3. Testando conexão com o banco...")
    testar_conexao(database='teste', user='root', password='')
    
    print("\n" + "=" * 50)
    print("EXEMPLO DE USO")
    print("=" * 50)
    
    # Exemplo de inserção de dados
    conn = conectar_banco(database='teste')
    if conn and conn.is_connected():
        cursor = conn.cursor()
        
        # Inserir um registro de exemplo
        try:
            cursor.execute("""
                INSERT INTO usuarios (nome, email) 
                VALUES ('João Silva', 'joao@email.com')
            """)
            conn.commit()
            print("\n✓ Registro inserido com sucesso!")
            
            # Consultar registros
            cursor.execute("SELECT * FROM usuarios")
            resultados = cursor.fetchall()
            
            print(f"\nRegistros na tabela usuarios: {len(resultados)}")
            for registro in resultados:
                print(f"  ID: {registro[0]}, Nome: {registro[1]}, Email: {registro[2]}")
                
        except Error as e:
            print(f"Erro: {e}")
        
        cursor.close()
        conn.close()